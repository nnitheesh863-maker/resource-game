import { randomUUID } from 'node:crypto';
import { getDatabaseMode } from '../config/db.js';
import { AchievementModel } from '../models/Achievement.js';
import { GameSessionModel } from '../models/GameSession.js';
import { LeaderboardModel } from '../models/Leaderboard.js';
import { LevelProgressModel } from '../models/LevelProgress.js';
import { PlayerProgressModel } from '../models/PlayerProgress.js';
import { ACHIEVEMENT_DEFS, computeVerifiedScore, getLevelMeta } from '../utils/levelRules.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';

const mem = {
  progress: new Map(),
  levels: new Map(), // key: `${playerId}:${levelId}`
  sessions: new Map(),
  achievements: new Map()
};

function defaultProgress(playerId, playerName = 'Guest Gardener') {
  return {
    playerId,
    playerName,
    unlockedLevels: ['level-01'],
    completedLevels: [],
    totalScore: 0,
    totalStars: 0,
    achievements: [],
    levels: {},
    lastPlayedAt: new Date().toISOString()
  };
}

function usingMongo() {
  return getDatabaseMode() === 'mongodb';
}

export class ProgressStore {
  async getProgress(playerId) {
    if (!usingMongo()) {
      const base = mem.progress.get(playerId) || defaultProgress(playerId);
      const levels = {};
      for (const [k, v] of mem.levels.entries()) {
        if (k.startsWith(`${playerId}:`)) {
          levels[v.levelId] = v;
        }
      }
      return { ...base, levels };
    }

    const [playerDoc, levelDocs] = await Promise.all([
      PlayerProgressModel.findOne({ playerId }).lean(),
      LevelProgressModel.find({ playerId }).limit(20).lean()
    ]);

    if (!playerDoc) {
      return defaultProgress(playerId);
    }

    const levels = {};
    for (const doc of levelDocs) {
      levels[doc.levelId] = {
        levelId: doc.levelId,
        completed: doc.completed,
        bestScore: doc.bestScore,
        bestTimeSec: doc.bestTimeSec,
        stars: doc.stars,
        attempts: doc.attempts,
        waterEfficiencyPct: doc.waterEfficiencyPct
      };
    }

    return {
      playerId: playerDoc.playerId,
      playerName: playerDoc.playerName,
      unlockedLevels: playerDoc.unlockedLevels,
      completedLevels: playerDoc.completedLevels,
      totalScore: playerDoc.totalScore,
      totalStars: playerDoc.totalStars,
      achievements: playerDoc.achievementIds,
      levels,
      lastPlayedAt: playerDoc.lastPlayedAt
    };
  }

  async saveLevelResult({ playerId, playerName, levelId, telemetry }) {
    const meta = getLevelMeta(levelId);
    if (!meta) {
      throw new ValidationError(`Unknown levelId "${levelId}"`);
    }

    // Recompute score & stars authoritatively on server
    const verified = computeVerifiedScore(levelId, telemetry);
    if (!verified) {
      throw new ValidationError('Unable to verify level telemetry');
    }

    const { score, stars } = verified;
    const nextLevelId = meta.nextLevelId;

    if (!usingMongo()) {
      const current = mem.progress.get(playerId) || defaultProgress(playerId, playerName);
      if (playerName) current.playerName = playerName;

      const key = `${playerId}:${levelId}`;
      const prevLvl = mem.levels.get(key) || {
        levelId,
        completed: false,
        bestScore: 0,
        bestTimeSec: null,
        stars: 0,
        attempts: 0,
        waterEfficiencyPct: 0
      };

      const updatedLvl = {
        levelId,
        completed: true,
        bestScore: Math.max(prevLvl.bestScore, score),
        bestTimeSec:
          prevLvl.bestTimeSec === null
            ? telemetry.timeTakenSec
            : Math.min(prevLvl.bestTimeSec, telemetry.timeTakenSec),
        stars: Math.max(prevLvl.stars, stars),
        attempts: prevLvl.attempts + 1,
        waterEfficiencyPct: Math.max(prevLvl.waterEfficiencyPct, telemetry.waterEfficiencyPct)
      };
      mem.levels.set(key, updatedLvl);

      if (!current.completedLevels.includes(levelId)) current.completedLevels.push(levelId);
      if (nextLevelId && !current.unlockedLevels.includes(nextLevelId)) {
        current.unlockedLevels.push(nextLevelId);
      }

      let totalScore = 0;
      let totalStars = 0;
      for (const [k, v] of mem.levels.entries()) {
        if (k.startsWith(`${playerId}:`)) {
          totalScore += v.bestScore;
          totalStars += v.stars;
        }
      }
      current.totalScore = totalScore;
      current.totalStars = totalStars;
      current.lastPlayedAt = new Date().toISOString();
      mem.progress.set(playerId, current);

      return {
        verifiedScore: score,
        verifiedStars: stars,
        progress: await this.getProgress(playerId)
      };
    }

    // MongoDB atomic upsert for LevelProgress
    const existingLvl = await LevelProgressModel.findOne({ playerId, levelId }).lean();
    const bestTimeSec =
      existingLvl?.bestTimeSec != null
        ? Math.min(existingLvl.bestTimeSec, telemetry.timeTakenSec)
        : telemetry.timeTakenSec;

    await LevelProgressModel.findOneAndUpdate(
      { playerId, levelId },
      {
        $set: {
          completed: true,
          bestTimeSec
        },
        $max: {
          bestScore: score,
          stars,
          waterEfficiencyPct: telemetry.waterEfficiencyPct
        },
        $inc: { attempts: 1 }
      },
      { upsert: true, returnDocument: 'after' }
    );

    const allLevels = await LevelProgressModel.find({ playerId }).limit(20).lean();
    const totalScore = allLevels.reduce((s, l) => s + (l.bestScore || 0), 0);
    const totalStars = allLevels.reduce((s, l) => s + (l.stars || 0), 0);

    const addUnlocked = nextLevelId ? ['level-01', levelId, nextLevelId] : ['level-01', levelId];

    const updatedPlayer = await PlayerProgressModel.findOneAndUpdate(
      { playerId },
      {
        $set: {
          ...(playerName ? { playerName } : {}),
          totalScore,
          totalStars,
          lastPlayedAt: new Date()
        },
        $addToSet: {
          completedLevels: levelId,
          unlockedLevels: { $each: addUnlocked }
        }
      },
      { upsert: true, returnDocument: 'after' }
    ).lean();

    await LeaderboardModel.findOneAndUpdate(
      { playerId },
      {
        $set: {
          playerName: updatedPlayer.playerName || 'Guest Gardener',
          totalScore,
          totalStars,
          completedCount: updatedPlayer.completedLevels.length,
          updatedAt: new Date()
        }
      },
      { upsert: true }
    );

    return {
      verifiedScore: score,
      verifiedStars: stars,
      progress: await this.getProgress(playerId)
    };
  }

  async startSession({ playerId, levelId }) {
    const meta = getLevelMeta(levelId);
    if (!meta) throw new ValidationError(`Unknown levelId "${levelId}"`);

    const sessionId = `sess_${randomUUID()}`;
    const doc = {
      sessionId,
      playerId,
      levelId,
      startTime: new Date().toISOString(),
      completionTime: null,
      timeTakenSec: 0,
      score: 0,
      stars: 0,
      status: 'active',
      reason: null
    };

    if (!usingMongo()) {
      mem.sessions.set(sessionId, doc);
      return doc;
    }

    const created = await GameSessionModel.create({
      sessionId,
      playerId,
      levelId,
      startTime: new Date(),
      status: 'active'
    });
    return {
      sessionId: created.sessionId,
      playerId: created.playerId,
      levelId: created.levelId,
      startTime: created.startTime,
      status: created.status
    };
  }

  async updateSession(sessionId, payload) {
    let verifiedScore = 0;
    let verifiedStars = 0;

    if (payload.status === 'completed' && payload.levelId) {
      const verified = computeVerifiedScore(payload.levelId, payload);
      if (verified) {
        verifiedScore = verified.score;
        verifiedStars = verified.stars;
      }
    }

    if (!usingMongo()) {
      const existing = mem.sessions.get(sessionId);
      if (!existing) throw new NotFoundError('Game session not found');
      const updated = {
        ...existing,
        status: payload.status,
        reason: payload.reason ?? existing.reason,
        completionTime: new Date().toISOString(),
        timeTakenSec: payload.timeTakenSec ?? existing.timeTakenSec,
        score: verifiedScore || existing.score,
        stars: verifiedStars || existing.stars
      };
      mem.sessions.set(sessionId, updated);
      return updated;
    }

    const updated = await GameSessionModel.findOneAndUpdate(
      { sessionId },
      {
        $set: {
          status: payload.status,
          reason: payload.reason ?? null,
          completionTime: new Date(),
          timeTakenSec: payload.timeTakenSec ?? 0,
          score: verifiedScore,
          stars: verifiedStars
        }
      },
      { returnDocument: 'after' }
    ).lean();

    if (!updated) throw new NotFoundError('Game session not found');
    return updated;
  }

  async unlockAchievement({ playerId, achievementId }) {
    const def = ACHIEVEMENT_DEFS.find((a) => a.id === achievementId);
    if (!def) throw new ValidationError(`Unknown achievement "${achievementId}"`);

    if (!usingMongo()) {
      const current = mem.progress.get(playerId) || defaultProgress(playerId);
      if (!current.achievements.includes(achievementId)) {
        current.achievements.push(achievementId);
      }
      mem.progress.set(playerId, current);
      return { achievement: def, unlocked: true };
    }

    await AchievementModel.findOneAndUpdate(
      { playerId, achievementId },
      { $setOnInsert: { playerId, achievementId, unlockedAt: new Date() } },
      { upsert: true }
    );
    await PlayerProgressModel.findOneAndUpdate(
      { playerId },
      { $addToSet: { achievementIds: achievementId } },
      { upsert: true }
    );

    return { achievement: def, unlocked: true };
  }

  async getLeaderboard(limit = 20) {
    const capped = Math.max(1, Math.min(50, limit));
    if (!usingMongo()) {
      return Array.from(mem.progress.values())
        .sort((a, b) => b.totalScore - a.totalScore || b.totalStars - a.totalStars)
        .slice(0, capped)
        .map((p, idx) => ({
          rank: idx + 1,
          playerId: p.playerId,
          playerName: p.playerName,
          totalScore: p.totalScore,
          totalStars: p.totalStars,
          completedCount: p.completedLevels.length
        }));
    }

    const docs = await LeaderboardModel.find({})
      .sort({ totalScore: -1, totalStars: -1, updatedAt: 1 })
      .limit(capped)
      .lean();

    return docs.map((d, idx) => ({
      rank: idx + 1,
      playerId: d.playerId,
      playerName: d.playerName,
      totalScore: d.totalScore,
      totalStars: d.totalStars,
      completedCount: d.completedCount
    }));
  }
}

export const progressStore = new ProgressStore();

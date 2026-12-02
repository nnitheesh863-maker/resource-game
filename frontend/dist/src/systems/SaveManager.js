const STORAGE_KEY = 'bonsai_archimedes_save_v1';

function createDefaultProgress() {
  const randomTag = Math.random().toString(36).slice(2, 10);
  return {
    playerId: `gardener_${randomTag}`,
    playerName: 'Guest Gardener',
    unlockedLevels: ['level-01'],
    completedLevels: [],
    totalScore: 0,
    totalStars: 0,
    achievements: [],
    levels: {},
    settings: {
      soundEnabled: true,
      musicEnabled: true,
      soundVolume: 0.75,
      musicVolume: 0.45,
      reducedMotion: false
    },
    lastPlayedAt: new Date().toISOString()
  };
}

/**
 * Manages localStorage guest persistence & settings with safe fallback for non-DOM tests.
 */
export class SaveManager {
  constructor() {
    this.memoryFallback = createDefaultProgress();
  }

  _hasStorage() {
    try {
      return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
    } catch {
      return false;
    }
  }

  load() {
    if (!this._hasStorage()) {
      return structuredClone(this.memoryFallback);
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = createDefaultProgress();
        this.save(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      const defaults = createDefaultProgress();
      return {
        ...defaults,
        ...parsed,
        settings: { ...defaults.settings, ...(parsed.settings || {}) },
        levels: parsed.levels || {},
        unlockedLevels: Array.isArray(parsed.unlockedLevels) && parsed.unlockedLevels.length > 0
          ? parsed.unlockedLevels
          : ['level-01'],
        completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements : []
      };
    } catch {
      return createDefaultProgress();
    }
  }

  save(progress) {
    progress.lastPlayedAt = new Date().toISOString();
    this.memoryFallback = structuredClone(progress);
    if (!this._hasStorage()) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  recordLevelWin(levelResult, nextLevelId, achievementSystem) {
    const progress = this.load();
    const prev = progress.levels[levelResult.levelId] || {
      levelId: levelResult.levelId,
      completed: false,
      bestScore: 0,
      stars: 0,
      bestTimeSec: null,
      waterEfficiencyPct: 0,
      attempts: 0
    };

    const updatedLevel = {
      levelId: levelResult.levelId,
      completed: true,
      bestScore: Math.max(prev.bestScore, levelResult.totalScore),
      stars: Math.max(prev.stars, levelResult.stars),
      bestTimeSec:
        prev.bestTimeSec === null
          ? levelResult.timeTakenSec
          : Math.min(prev.bestTimeSec, levelResult.timeTakenSec),
      waterEfficiencyPct: Math.max(prev.waterEfficiencyPct, levelResult.waterEfficiencyPct),
      attempts: prev.attempts + 1
    };

    progress.levels[levelResult.levelId] = updatedLevel;

    if (!progress.completedLevels.includes(levelResult.levelId)) {
      progress.completedLevels.push(levelResult.levelId);
    }
    if (nextLevelId && !progress.unlockedLevels.includes(nextLevelId)) {
      progress.unlockedLevels.push(nextLevelId);
    }

    progress.totalScore = Object.values(progress.levels).reduce((sum, l) => sum + l.bestScore, 0);
    progress.totalStars = Object.values(progress.levels).reduce((sum, l) => sum + l.stars, 0);

    let newlyUnlocked = [];
    if (achievementSystem) {
      const achEval = achievementSystem.evaluateUnlocked(levelResult, progress);
      progress.achievements = achEval.allAchievements;
      newlyUnlocked = achEval.newlyUnlocked;
    }

    this.save(progress);
    return { progress, newlyUnlocked };
  }

  recordAttempt(levelId) {
    const progress = this.load();
    const prev = progress.levels[levelId] || {
      levelId,
      completed: false,
      bestScore: 0,
      stars: 0,
      bestTimeSec: null,
      waterEfficiencyPct: 0,
      attempts: 0
    };
    prev.attempts += 1;
    progress.levels[levelId] = prev;
    this.save(progress);
    return progress;
  }

  updateSettings(partialSettings) {
    const progress = this.load();
    progress.settings = { ...progress.settings, ...partialSettings };
    this.save(progress);
    return progress.settings;
  }

  mergeRemoteProgress(remote) {
    if (!remote) return this.load();
    const local = this.load();
    const mergedLevels = { ...local.levels };

    for (const [lvlId, rData] of Object.entries(remote.levels || {})) {
      const lData = mergedLevels[lvlId] || {
        levelId: lvlId,
        completed: false,
        bestScore: 0,
        stars: 0,
        bestTimeSec: null,
        waterEfficiencyPct: 0,
        attempts: 0
      };
      mergedLevels[lvlId] = {
        levelId: lvlId,
        completed: lData.completed || Boolean(rData.completed),
        bestScore: Math.max(lData.bestScore || 0, rData.bestScore || 0),
        stars: Math.max(lData.stars || 0, rData.stars || 0),
        bestTimeSec:
          lData.bestTimeSec === null
            ? rData.bestTimeSec ?? null
            : rData.bestTimeSec != null
            ? Math.min(lData.bestTimeSec, rData.bestTimeSec)
            : lData.bestTimeSec,
        waterEfficiencyPct: Math.max(lData.waterEfficiencyPct || 0, rData.waterEfficiencyPct || 0),
        attempts: Math.max(lData.attempts || 0, rData.attempts || 0)
      };
    }

    const unlocked = Array.from(new Set([...(local.unlockedLevels || []), ...(remote.unlockedLevels || [])]));
    const completed = Array.from(new Set([...(local.completedLevels || []), ...(remote.completedLevels || [])]));
    const achievements = Array.from(new Set([...(local.achievements || []), ...(remote.achievements || [])]));

    const merged = {
      ...local,
      unlockedLevels: unlocked,
      completedLevels: completed,
      achievements,
      levels: mergedLevels,
      totalScore: Object.values(mergedLevels).reduce((sum, l) => sum + l.bestScore, 0),
      totalStars: Object.values(mergedLevels).reduce((sum, l) => sum + l.stars, 0)
    };
    this.save(merged);
    return merged;
  }
}

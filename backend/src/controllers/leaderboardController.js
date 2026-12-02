import { progressStore } from '../services/progressStore.js';

export async function getLeaderboard(req, res, next) {
  try {
    const limit = Number(req.query.limit || 20);
    const entries = await progressStore.getLeaderboard(Number.isFinite(limit) ? limit : 20);
    res.json({ leaderboard: entries });
  } catch (err) {
    next(err);
  }
}

import { progressStore } from '../services/progressStore.js';
import { unlockAchievementSchema } from '../validators/schemas.js';

export async function unlockAchievement(req, res, next) {
  try {
    const body = unlockAchievementSchema.parse(req.body);
    const result = await progressStore.unlockAchievement(body);

    const io = req.app.get('io');
    if (io) {
      io.to(`player:${body.playerId}`).emit('achievement:unlocked', result);
    }

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

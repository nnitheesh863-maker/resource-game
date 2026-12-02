import { progressStore } from '../services/progressStore.js';
import { playerIdSchema, saveProgressSchema } from '../validators/schemas.js';

export async function getProgress(req, res, next) {
  try {
    const playerId = playerIdSchema.parse(req.query.playerId);
    const progress = await progressStore.getProgress(playerId);
    res.json({ progress });
  } catch (err) {
    next(err);
  }
}

export async function saveProgress(req, res, next) {
  try {
    const body = saveProgressSchema.parse(req.body);
    const result = await progressStore.saveLevelResult(body);

    const io = req.app.get('io');
    if (io) {
      io.to(`player:${body.playerId}`).emit('progress:updated', result.progress);
    }

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

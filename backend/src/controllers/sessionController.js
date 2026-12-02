import { progressStore } from '../services/progressStore.js';
import { createSessionSchema, updateSessionSchema } from '../validators/schemas.js';

export async function startSession(req, res, next) {
  try {
    const body = createSessionSchema.parse(req.body);
    const session = await progressStore.startSession(body);
    res.status(201).json({ session });
  } catch (err) {
    next(err);
  }
}

export async function updateSession(req, res, next) {
  try {
    const body = updateSessionSchema.parse(req.body);
    const session = await progressStore.updateSession(req.params.sessionId, body);
    res.json({ session });
  } catch (err) {
    next(err);
  }
}

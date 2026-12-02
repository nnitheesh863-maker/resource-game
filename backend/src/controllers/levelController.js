import { NotFoundError } from '../utils/errors.js';
import { getLevelMeta, LEVEL_METADATA } from '../utils/levelRules.js';

export function listLevels(req, res) {
  res.json({ levels: LEVEL_METADATA });
}

export function getLevel(req, res, next) {
  const meta = getLevelMeta(req.params.levelId);
  if (!meta) {
    return next(new NotFoundError(`Level "${req.params.levelId}" not found`));
  }
  return res.json({ level: meta });
}

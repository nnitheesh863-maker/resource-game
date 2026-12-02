import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * Optional JWT token verification supporting guest mode seamlessly.
 */
export function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }
  const token = authHeader.slice(7);
  try {
    req.user = jwt.verify(token, env.JWT_SECRET);
  } catch {
    req.user = null;
  }
  return next();
}

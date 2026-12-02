import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';

export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'Invalid request payload',
      details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message }))
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {})
    });
  }

  console.error('[API Error]', err);
  return res.status(500).json({
    error: 'INTERNAL_ERROR',
    message: 'An unexpected server error occurred'
  });
}

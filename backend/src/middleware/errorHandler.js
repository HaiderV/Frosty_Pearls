import { env } from '../config/env.js';

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.statusCode || err.status || 500;
  const isServerError = statusCode >= 500;

  console.error(`[ERROR] ${req.method} ${req.originalUrl} (${statusCode}):`, err.message);

  const message =
    isServerError && env.isProduction
      ? 'Internal server error'
      : err.message || 'Internal server error';

  res.status(statusCode).json({
    success: false,
    message,
  });
}


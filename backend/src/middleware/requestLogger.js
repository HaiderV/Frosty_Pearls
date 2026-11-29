import { env } from '../config/env.js';

export function requestLogger(req, res, next) {
  if (env.isProduction) {
    return next();
  }

  const startTime = Date.now();

  res.on('finish', () => {
    const durationMs = Date.now() - startTime;
    console.log(`[HTTP] ${req.method} ${req.originalUrl} ${res.statusCode} - ${durationMs}ms`);
  });

  next();
}


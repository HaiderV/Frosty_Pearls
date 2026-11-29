import { env } from './config/env.js';
import app from './app.js';
import { testDatabaseConnection, closePool } from './config/db.js';

let server;
let isShuttingDown = false;

async function shutdown(signal, exitCode = 0) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`[SERVER] ${signal} received. Starting graceful shutdown...`);

  const forceExitTimer = setTimeout(() => {
    console.error('[SERVER] Graceful shutdown timed out. Forcing exit.');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      console.log('[SERVER] HTTP server closed.');
    }

    await closePool();
    process.exit(exitCode);
  } catch (err) {
    console.error('[SERVER] Error during shutdown:', err.message);
    process.exit(1);
  }
}

process.on('uncaughtException', (err) => {
  console.error('[PROCESS] Uncaught Exception:', err.message);
  shutdown('uncaughtException', 1);
});

process.on('unhandledRejection', (reason) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  console.error('[PROCESS] Unhandled Rejection:', message);
  shutdown('unhandledRejection', 1);
});

process.on('SIGINT', () => shutdown('SIGINT', 0));
process.on('SIGTERM', () => shutdown('SIGTERM', 0));

async function startServer() {
  server = app.listen(env.port, () => {
    console.log(
      `[SERVER] Frosty Pearls backend is running on http://localhost:${env.port} (${env.nodeEnv})`
    );
  });

  server.on('error', (err) => {
    console.error('[SERVER] Failed to start HTTP server:', err.message);
    shutdown('serverError', 1);
  });

  try {
    await testDatabaseConnection();
    console.log('[DB] Connected to Neon PostgreSQL successfully.');
  } catch (err) {
    console.error(
      '[DB] Initial Neon PostgreSQL connection failed:',
      err.code || err.message
    );
  }
}

startServer();


// Process bootstrap.
// WHY: this is the composition root that actually starts the HTTP server. It also
// installs graceful-shutdown and last-resort crash handlers. Keeping this separate
// from app.js means: (a) tests import the app without a live port, and (b) all the
// process-level concerns (signals, unhandled rejections) live in exactly one place.
//
// In later stages this file will also open the DB connection (8.2) and, on boot,
// run the sync-job restart-recovery routine agreed in Phase 3/4 (mark orphaned
// "running" jobs as failed) BEFORE accepting traffic.

import { createApp } from './app.js';
import { config } from './config/index.js';
import { logger } from './shared/logger/index.js';
import { connectDatabase, disconnectDatabase, isDbConnected } from './shared/db/index.js';
import { cache } from './shared/cache/index.js';
import { jobQueue } from './shared/jobs/index.js';
import { runRestartRecovery } from './shared/sync/index.js';

async function bootstrap() {
  // Open the DB connection BEFORE accepting traffic. In production a failure here
  // is fatal (throws) and the process exits; in dev it degrades gracefully.
  await connectDatabase();

  // Restart recovery: mark any sync jobs left "running"/"pending" by a previous
  // process as failed, and flip their connections to "error" (manual retry). Only
  // runs when a DB is actually connected.
  if (isDbConnected()) {
    await runRestartRecovery();
  }

  const app = createApp();

  const server = app.listen(config.PORT, () => {
    logger.info({ port: config.PORT }, 'Server listening');
  });

  // Graceful shutdown: stop new connections, then tear down queue, cache, and DB.
  const shutdown = async (signal) => {
    logger.info({ signal }, 'Shutting down');
    server.close(async () => {
      try {
        await jobQueue.shutdown();
        await cache.stop();
        await disconnectDatabase();
      } catch (err) {
        logger.error({ err }, 'Error during shutdown');
      }
      logger.info('Shutdown complete');
      process.exit(0);
    });
    // Force-exit if something hangs.
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  // Never let an unhandled async error silently corrupt state.
  process.on('unhandledRejection', (reason) => {
    logger.error({ reason }, 'Unhandled promise rejection');
  });
  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'Uncaught exception — exiting');
    process.exit(1);
  });

  return server;
}

bootstrap();

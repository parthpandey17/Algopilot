import 'dotenv/config';
import app from './app.js';
import { config } from './config/index.js';
import { logger } from './utils/logger.js';
import { getRedisClient } from './config/redis.js';
import { prisma } from './config/prisma.js';

const start = async () => {
  try {
    // Connect DB
    await prisma.$connect();
    logger.info('PostgreSQL connected');

    // Connect Redis (optional, non-fatal)
    try {
      const redis = getRedisClient();
      await redis.connect();
    } catch (err) {
      logger.warn('Redis unavailable, caching disabled', { error: err.message });
    }

    // Start server
    app.listen(config.port, () => {
      logger.info(`AlgoPilot API running on port ${config.port} [${config.env}]`);
    });
  } catch (err) {
    logger.error('Failed to start server', { error: err.message });
    process.exit(1);
  }
};

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('unhandledRejection', (err) => {
  logger.error('Unhandled rejection', { error: err.message });
});

start();

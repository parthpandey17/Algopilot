import Redis from 'ioredis';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

let redisClient = null;

export const getRedisClient = () => {
  if (!redisClient) {
    redisClient = new Redis(config.redisUrl, {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        if (times > 3) return null;
        return Math.min(times * 200, 2000);
      },
      lazyConnect: true,
    });

    redisClient.on('connect', () => logger.info('Redis connected'));
    redisClient.on('error', (err) => logger.error('Redis error:', { error: err.message }));
    redisClient.on('close', () => logger.warn('Redis connection closed'));
  }
  return redisClient;
};

export const cacheGet = async (key) => {
  try {
    const client = getRedisClient();
    const val = await client.get(key);
    return val ? JSON.parse(val) : null;
  } catch (err) {
    logger.error('Cache get error', { key, error: err.message });
    return null;
  }
};

export const cacheSet = async (key, value, ttlSeconds = 3600) => {
  try {
    const client = getRedisClient();
    await client.setex(key, ttlSeconds, JSON.stringify(value));
    return true;
  } catch (err) {
    logger.error('Cache set error', { key, error: err.message });
    return false;
  }
};

export const cacheDelete = async (key) => {
  try {
    const client = getRedisClient();
    await client.del(key);
    return true;
  } catch (err) {
    logger.error('Cache delete error', { key, error: err.message });
    return false;
  }
};

export const cacheDeletePattern = async (pattern) => {
  try {
    const client = getRedisClient();
    const keys = await client.keys(pattern);
    if (keys.length > 0) await client.del(...keys);
    return true;
  } catch (err) {
    logger.error('Cache delete pattern error', { pattern, error: err.message });
    return false;
  }
};

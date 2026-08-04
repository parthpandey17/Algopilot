// MongoDB connection (Mongoose).
// WHY: one module owns the connection lifecycle so the rest of the app never calls
// mongoose.connect directly. It reports a readable state for the /ready probe and
// exposes connect/disconnect for the bootstrap and graceful-shutdown paths.
//
// Failure policy: in production, a failed INITIAL connection is fatal (the app is
// useless without its DB, so we surface it and let the orchestrator restart us).
// In development we log and continue so local work without a DB still boots.

import mongoose from 'mongoose';
import { config } from '../../config/index.js';
import { logger } from '../logger/index.js';

const READY_STATE = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };

let attempted = false;

export function getDbState() {
  return READY_STATE[mongoose.connection.readyState] ?? 'unknown';
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

export async function connectDatabase() {
  attempted = true;

  if (!config.MONGO_URI) {
    // Allowed in dev/test only; guarded to be fatal in prod (see below).
    if (config.isProd) {
      throw new Error('MONGO_URI is required in production');
    }
    logger.warn('MONGO_URI not set — starting WITHOUT a database (dev only)');
    return null;
  }

  // Fail fast on a bad URI/unreachable server rather than buffering commands forever.
  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => logger.info('MongoDB connected'));
  mongoose.connection.on('error', (err) => logger.error({ err }, 'MongoDB error'));
  mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));

  try {
    await mongoose.connect(config.MONGO_URI, {
      serverSelectionTimeoutMS: 5000, // don't hang forever if the server is down
      maxPoolSize: 10,
    });
    return mongoose.connection;
  } catch (err) {
    if (config.isProd) throw err; // fatal in prod
    logger.error({ err }, 'Initial MongoDB connection failed — continuing (dev)');
    return null;
  }
}

export async function disconnectDatabase() {
  if (attempted && mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('MongoDB connection closed');
  }
}

export default { connectDatabase, disconnectDatabase, getDbState, isDbConnected };

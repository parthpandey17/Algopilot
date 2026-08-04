// Express application assembly.
// WHY: `app.js` builds and returns the configured Express app but does NOT start
// listening — that's `server.js`. Splitting them means tests can import the app and
// hit routes with supertest without binding a port. The middleware order below is
// deliberate and matches the Phase-4 pipeline:
//   security headers -> CORS -> body parsing (size-limited) -> request id/logging
//   -> routes -> 404 -> centralized error handler (always last).

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';

import { config } from './config/index.js';
import { requestId } from './shared/middleware/requestId.js';
import { errorHandler } from './shared/middleware/errorHandler.js';
import { notFound } from './shared/middleware/notFound.js';
import { globalLimiter } from './shared/middleware/rateLimit.js';
import healthRoutes from './routes/health.js';
import authRoutes from './shared/auth/authRoutes.js';
import userRoutes from './shared/users/userRoutes.js';
import connectionsRoutes from './shared/connections/connectionsRoutes.js';
import platformsRoutes from './platforms/platformsRoutes.js';
import { platformRoutes } from './platforms/index.js';
import aiRoutes from './ai/aiRoutes.js';
import demoRoutes from './demo/demoRoutes.js';

export function createApp() {
  const app = express();

  // Trust the first proxy (needed later for correct client IPs behind a load
  // balancer, e.g. for rate limiting). Safe default for typical deployments.
  app.set('trust proxy', 1);

  // 1) Security headers (CSP tuned later when we serve/allow specific origins).
  app.use(helmet());

  // 2) CORS: strict allowlist from config; credentials enabled so the future
  //    httpOnly refresh cookie (Phase 4) can be sent by the browser client.
  app.use(
    cors({
      origin: config.CORS_ORIGINS,
      credentials: true,
    }),
  );

  // 3) Correlation id + per-request child logger FIRST, so even body-parser failures
  //    (malformed JSON / oversized payload) produce an envelope with a requestId.
  app.use(requestId);

  // 4) Body parsing with a hard size cap (defense against oversized payloads).
  app.use(express.json({ limit: config.BODY_LIMIT }));

  // 4b) Cookie parsing — needed for the httpOnly refresh-token + OAuth tx cookies.
  app.use(cookieParser());

  // 4c) Global rate limit (broad abuse shield). Auth endpoints add a stricter tier.
  app.use('/api/v1', globalLimiter);

  // 5) Routes. Everything is namespaced under /api/v1 (URI versioning, Phase 4).
  app.use('/api/v1', healthRoutes);
  app.use('/api/v1', authRoutes);
  app.use('/api/v1', userRoutes);
  app.use('/api/v1', platformsRoutes);
  app.use('/api/v1', connectionsRoutes);
  for (const r of platformRoutes) app.use('/api/v1', r);
  app.use('/api/v1', aiRoutes);
  app.use('/api/v1', demoRoutes);

  // 6) Unmatched route -> domain NotFound -> funnel.
  app.use(notFound);

  // 7) Centralized error funnel. MUST be last.
  app.use(errorHandler);

  return app;
}

export default createApp;

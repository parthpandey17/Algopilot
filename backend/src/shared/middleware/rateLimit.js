// Rate limiting.
// WHY: two tiers (Phase 4) — a broad global limit as an abuse shield, and a stricter
// limit on auth endpoints to blunt credential stuffing / brute force. We wrap
// express-rate-limit so that when a limit trips, it flows through OUR error funnel
// (RateLimitError → 429 + Retry-After + uniform envelope) instead of the library's
// default response. The store is in-memory for v1 (per replica); swapping to a
// shared store (Redis) later is a store option, no call-site change.

import rateLimit from 'express-rate-limit';
import { config } from '../../config/index.js';
import { RateLimitError } from '../errors/AppError.js';

function makeLimiter({ windowMs, max, keyById = false }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true, // adds RateLimit-* headers
    legacyHeaders: false,
    keyGenerator: keyById ? (req) => req.user?.id || req.ip : undefined,
    handler: (req, _res, next) => {
      const retryAfter = Math.ceil(windowMs / 1000);
      next(new RateLimitError('Too many requests, please try again later', retryAfter));
    },
  });
}

export const globalLimiter = makeLimiter({
  windowMs: config.GLOBAL_RATE_LIMIT_WINDOW_MS,
  max: config.GLOBAL_RATE_LIMIT_MAX,
});

export const authLimiter = makeLimiter({
  windowMs: config.AUTH_RATE_LIMIT_WINDOW_MS,
  max: config.AUTH_RATE_LIMIT_MAX,
});

export default { globalLimiter, authLimiter };

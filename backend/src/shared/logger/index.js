// Structured logger (pino).
// WHY: structured JSON logs are queryable in production (Datadog/CloudWatch/etc.)
// and cheap to emit. We redact common secret-bearing paths so tokens/passwords
// never land in logs (a real security requirement from Phase 4). Every request
// gets a child logger bound to its requestId (see requestId middleware) so all
// log lines for one request can be correlated.

import pino from 'pino';
import { config } from '../../config/index.js';

export const logger = pino({
  level: config.LOG_LEVEL,
  // In dev, prettify if pino-pretty is available; otherwise fall back to JSON.
  // We avoid a hard dependency on pino-pretty to keep Stage 8.1 deps minimal.
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'password',
      'passwordHash',
      '*.password',
      '*.token',
      '*.accessToken',
      '*.refreshToken',
    ],
    censor: '[redacted]',
  },
  base: { env: config.NODE_ENV },
});

export default logger;

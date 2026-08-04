// Central error funnel.
// WHY: this is the ONLY place that turns thrown errors into HTTP responses, so the
// error envelope is uniform across the whole API (Phase 4). Known AppErrors map to
// their statusCode/code; anything else is treated as an unexpected 500 with details
// hidden in production (never leak stack traces / internals to clients). It also
// sets Retry-After for rate-limit errors.

import { AppError } from '../errors/AppError.js';
import { config } from '../../config/index.js';

// eslint-disable-next-line no-unused-vars -- Express requires the 4-arg signature.
export function errorHandler(err, req, res, next) {
  const isApp = err instanceof AppError;

  // Known non-AppError client errors (e.g. body-parser: payload too large / malformed
  // JSON) carry a numeric status + `expose`. Map them to a proper 4xx envelope instead
  // of a generic 500, without leaking internals.
  const httpStatus = err?.status ?? err?.statusCode;
  const isClientHttpError = !isApp && typeof httpStatus === 'number' && httpStatus >= 400 && httpStatus < 500;

  let statusCode;
  let code;
  let message;
  if (isApp) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
  } else if (isClientHttpError) {
    statusCode = httpStatus;
    code = err.type === 'entity.too.large' ? 'PAYLOAD_TOO_LARGE'
      : err.type === 'entity.parse.failed' ? 'MALFORMED_JSON'
      : statusCode === 413 ? 'PAYLOAD_TOO_LARGE'
      : 'BAD_REQUEST';
    message = err.expose ? err.message : 'Invalid request';
  } else {
    statusCode = 500;
    code = 'INTERNAL';
    message = config.isDev ? err.message : 'Something went wrong';
  }

  // Logging policy:
  //  - Unexpected errors (not an AppError, or non-operational) => error + full stack.
  //    These are bugs we want to alert on.
  //  - Operational AppErrors (expected: validation, auth, not-configured, upstream)
  //    => warn/info WITHOUT a stack trace, even for 5xx like 501/502. They're handled
  //    conditions, not crashes, so a stack would just be noise.
  const log = req.log ?? console;
  if (!isApp && !isClientHttpError) {
    log.error({ err, code, statusCode }, 'Request failed');
  } else if (statusCode >= 500) {
    log.warn({ code, statusCode, reason: err.message }, 'Request failed (operational)');
  } else {
    log.info({ code, statusCode, reason: err.message }, 'Request rejected');
  }

  if (code === 'RATE_LIMITED' && err.details?.retryAfterSeconds) {
    res.setHeader('Retry-After', String(err.details.retryAfterSeconds));
  }

  res.status(statusCode).json({
    error: {
      code,
      message,
      details: isApp ? err.details ?? undefined : undefined,
      requestId: req.id,
    },
  });
}

export default errorHandler;

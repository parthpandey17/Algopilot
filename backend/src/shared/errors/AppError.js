// Typed error hierarchy.
// WHY: services/controllers throw *domain* errors (NotFound, Conflict, ...),
// never raw HTTP. A single error-handling middleware (errorHandler.js) maps these
// to status codes + the uniform response envelope agreed in Phase 4. This keeps
// business layers ignorant of HTTP and makes error responses consistent + testable.
//
// Every AppError carries:
//   - statusCode: HTTP status the funnel will use
//   - code: stable machine-readable string for clients (from the Phase-4 taxonomy)
//   - details: optional structured info (e.g., field-level validation issues)
//   - isOperational: true => expected/handled; false/unknown => a bug to alert on

export class AppError extends Error {
  constructor(message, { statusCode = 500, code = 'INTERNAL', details = null } = {}) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace?.(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed', details = null) {
    super(message, { statusCode: 400, code: 'VALIDATION_ERROR', details });
  }
}

export class UnauthenticatedError extends AppError {
  constructor(message = 'Authentication required', code = 'UNAUTHENTICATED') {
    super(message, { statusCode: 401, code });
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Not allowed') {
    super(message, { statusCode: 403, code: 'FORBIDDEN' });
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, { statusCode: 404, code: 'NOT_FOUND' });
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Conflict', details = null) {
    super(message, { statusCode: 409, code: 'CONFLICT', details });
  }
}

export class RateLimitError extends AppError {
  constructor(message = 'Too many requests', retryAfterSeconds = null) {
    super(message, {
      statusCode: 429,
      code: 'RATE_LIMITED',
      details: retryAfterSeconds ? { retryAfterSeconds } : null,
    });
  }
}

export class UpstreamError extends AppError {
  constructor(message = 'Upstream service unavailable', details = null) {
    super(message, { statusCode: 502, code: 'UPSTREAM_UNAVAILABLE', details });
  }
}

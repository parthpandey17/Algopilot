// 404 for unmatched routes.
// WHY: reaching this middleware means no route matched. We throw a domain
// NotFoundError so it flows through the SAME error funnel as everything else,
// producing an identical error envelope (no special-case JSON here).

import { NotFoundError } from '../errors/AppError.js';

export function notFound(req, _res, next) {
  next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));
}

export default notFound;

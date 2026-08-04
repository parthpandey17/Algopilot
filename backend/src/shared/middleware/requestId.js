// Request correlation.
// WHY: every request gets a stable id (honored from an inbound `X-Request-Id`
// if a proxy/gateway set one, else generated). We attach a child logger bound to
// that id, echo it back in the response header, and expose it on req so the error
// funnel can include it in the error envelope (Phase 4). This is what lets support
// trace "requestId req_..." straight to the exact log lines.

import { randomUUID } from 'node:crypto';
import { logger } from '../logger/index.js';

export function requestId(req, res, next) {
  const incoming = req.headers['x-request-id'];
  const id = typeof incoming === 'string' && incoming.length <= 128 ? incoming : `req_${randomUUID()}`;

  req.id = id;
  req.log = logger.child({ requestId: id });
  res.setHeader('X-Request-Id', id);

  next();
}

export default requestId;

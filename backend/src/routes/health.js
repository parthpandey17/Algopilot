// Health & readiness routes.
// WHY two probes:
//   /health  — liveness: "is the process up?" Cheap, no dependencies. Never fails
//              because a downstream is down (used by load balancers to decide restart).
//   /ready   — readiness: "can this instance serve real traffic?" Reports the DB
//              connection state and cache stats, and returns 503 when the DB isn't
//              connected so a load balancer stops routing to it until it recovers.

import { Router } from 'express';
import { config } from '../config/index.js';
import { getDbState, isDbConnected } from '../shared/db/index.js';
import { cache } from '../shared/cache/index.js';

const router = Router();

router.get('/health', (req, res) => {
  res.json({
    data: {
      status: 'ok',
      service: 'coding-profile-analyzer-backend',
      env: config.NODE_ENV,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
    meta: { requestId: req.id },
  });
});

router.get('/ready', (req, res) => {
  // In dev without a configured DB we still report "ready" so local work proceeds;
  // in production a missing/disconnected DB makes the instance not-ready (503).
  const dbOk = isDbConnected() || (!config.MONGO_URI && !config.isProd);
  const ready = dbOk;

  res.status(ready ? 200 : 503).json({
    data: {
      ready,
      db: { state: getDbState(), configured: Boolean(config.MONGO_URI) },
      cache: cache.stats(),
    },
    meta: { requestId: req.id },
  });
});

export default router;

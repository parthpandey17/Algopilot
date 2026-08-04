// JobQueue wiring (composition).
// WHY: the ONLY place that picks a concrete queue. Business code imports `jobQueue`
// (typed as JobQueue). To move to BullMQ/SQS later, construct that adapter here and
// nothing else changes.

import { InMemoryJobQueue } from './InMemoryJobQueue.js';
import { config } from '../../config/index.js';

export const jobQueue = new InMemoryJobQueue({
  concurrency: config.JOB_CONCURRENCY,
  defaultMaxAttempts: config.JOB_MAX_ATTEMPTS,
});

export { JobQueue } from './JobQueue.js';
export { InMemoryJobQueue } from './InMemoryJobQueue.js';
export default jobQueue;

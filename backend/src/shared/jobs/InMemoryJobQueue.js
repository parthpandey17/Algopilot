// InMemoryJobQueue — the v1 JobQueue implementation.
// WHY: Phase 2/6 chose an in-process queue (no Redis) with a clear upgrade path.
// This implements every behavior we committed to:
//   • status tracking      : pending -> running -> completed | failed
//   • limited retries      : failed jobs re-run with exponential backoff up to maxAttempts
//   • duplicate prevention : an active dedupeKey returns the EXISTING job (idempotent
//                            connect/refresh — matches the Phase-4 "one active sync
//                            per profile" rule)
//   • progress reporting   : handlers call onProgress(percent, message, phase)
//   • graceful errors      : handler throws are caught, recorded, and retried/failed
//   • lifecycle events     : emits 'job:updated' with a job snapshot so a later stage
//                            (8.4) can PERSIST job state to Mongo for restart recovery.
//
// Trade-off (accepted in Phase 2): jobs live in memory, so a process restart loses
// in-flight jobs. Restart recovery (mark orphaned jobs failed + allow manual retry)
// is handled in Stage 8.4 via the persisted sync_jobs collection, using these events.

import { EventEmitter } from 'node:events';
import { randomUUID } from 'node:crypto';
import { logger } from '../logger/index.js';

export class InMemoryJobQueue extends JobQueueEventsBase() {
  constructor({ concurrency = 2, defaultMaxAttempts = 3, baseBackoffMs = 500, maxBackoffMs = 10_000 } = {}) {
    super();
    this._handlers = new Map(); // name -> handler
    this._jobs = new Map(); // id -> job
    this._byDedupe = new Map(); // dedupeKey -> jobId (ACTIVE jobs only)
    this._pending = []; // FIFO of job ids waiting to run
    this._running = 0;
    this._concurrency = concurrency;
    this._defaultMaxAttempts = defaultMaxAttempts;
    this._baseBackoffMs = baseBackoffMs;
    this._maxBackoffMs = maxBackoffMs;
    this._stopped = false;
    this._timers = new Set(); // pending retry timers, cleared on shutdown
  }

  register(name, handler) {
    if (typeof handler !== 'function') throw new Error(`Handler for "${name}" must be a function`);
    this._handlers.set(name, handler);
  }

  enqueue(name, payload = {}, { dedupeKey = null, maxAttempts } = {}) {
    // Duplicate prevention: if an active job with this dedupeKey exists, return it.
    if (dedupeKey && this._byDedupe.has(dedupeKey)) {
      const existing = this._jobs.get(this._byDedupe.get(dedupeKey));
      return { job: this._snapshot(existing), deduped: true };
    }

    const job = {
      id: `job_${randomUUID()}`,
      name,
      payload,
      status: 'pending',
      attempts: 0,
      maxAttempts: maxAttempts ?? this._defaultMaxAttempts,
      progress: { percent: 0, message: 'Queued', phase: 'queued' },
      error: null,
      dedupeKey,
      createdAt: new Date(),
      startedAt: null,
      finishedAt: null,
    };

    this._jobs.set(job.id, job);
    if (dedupeKey) this._byDedupe.set(dedupeKey, job.id);
    this._pending.push(job.id);
    this._emit(job);
    // Defer processing to the next tick so enqueue is NON-BLOCKING: callers get back
    // a 'pending' job immediately (the API returns 202 without waiting on the work).
    this._schedulePump();

    return { job: this._snapshot(job), deduped: false };
  }

  getJob(id) {
    const job = this._jobs.get(id);
    return job ? this._snapshot(job) : null;
  }

  getJobByDedupeKey(key) {
    const id = this._byDedupe.get(key);
    return id ? this.getJob(id) : null;
  }

  async shutdown() {
    this._stopped = true;
    for (const t of this._timers) clearTimeout(t);
    this._timers.clear();
  }

  // ---- internals ----

  _schedulePump() {
    if (this._stopped) return;
    setImmediate(() => this._pump());
  }

  _pump() {
    while (!this._stopped && this._running < this._concurrency && this._pending.length > 0) {
      const id = this._pending.shift();
      const job = this._jobs.get(id);
      if (job && job.status === 'pending') this._run(job);
    }
  }

  async _run(job) {
    const handler = this._handlers.get(job.name);
    this._running++;
    job.status = 'running';
    job.attempts++;
    job.startedAt = job.startedAt ?? new Date();
    job.progress = { percent: 0, message: 'Started', phase: 'start' };
    this._emit(job);

    if (!handler) {
      return this._fail(job, { code: 'NO_HANDLER', message: `No handler registered for "${job.name}"` }, false);
    }

    const onProgress = (percent, message = '', phase = 'progress') => {
      job.progress = { percent: Math.max(0, Math.min(100, Math.round(percent))), message, phase };
      this._emit(job);
    };

    try {
      const result = await handler(job.payload, { onProgress, job: this._snapshot(job) });
      job.status = 'completed';
      job.progress = { percent: 100, message: 'Completed', phase: 'done' };
      job.result = result ?? null;
      job.finishedAt = new Date();
      this._clearActive(job);
      this._emit(job);
    } catch (err) {
      const canRetry = job.attempts < job.maxAttempts;
      this._fail(job, { code: err.code ?? 'JOB_ERROR', message: err.message ?? 'Job failed' }, canRetry);
    } finally {
      this._running--;
      this._schedulePump();
    }
  }

  _fail(job, error, canRetry) {
    job.error = error;
    if (canRetry) {
      // Exponential backoff with a cap; re-queue for another attempt.
      const delay = Math.min(this._baseBackoffMs * 2 ** (job.attempts - 1), this._maxBackoffMs);
      job.status = 'pending';
      job.progress = { percent: 0, message: `Retry in ${delay}ms (attempt ${job.attempts}/${job.maxAttempts})`, phase: 'retry' };
      this._emit(job);
      const timer = setTimeout(() => {
        this._timers.delete(timer);
        if (this._stopped) return;
        this._pending.push(job.id);
        this._schedulePump();
      }, delay);
      this._timers.add(timer);
    } else {
      job.status = 'failed';
      job.finishedAt = new Date();
      this._clearActive(job);
      logger.warn({ jobId: job.id, name: job.name, error }, 'Job failed permanently');
      this._emit(job);
    }
  }

  _clearActive(job) {
    if (job.dedupeKey && this._byDedupe.get(job.dedupeKey) === job.id) {
      this._byDedupe.delete(job.dedupeKey);
    }
  }

  _emit(job) {
    this.emit('job:updated', this._snapshot(job));
  }

  _snapshot(job) {
    // Return a shallow copy so listeners can't mutate internal state.
    return { ...job, progress: { ...job.progress }, error: job.error ? { ...job.error } : null };
  }
}

// Small helper so the class can extend EventEmitter while keeping the header readable.
function JobQueueEventsBase() {
  return class extends EventEmitter {};
}

export default InMemoryJobQueue;

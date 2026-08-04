// JobQueue PORT (interface contract).
// WHY: the business layer enqueues work through THIS interface and never knows
// whether the queue is in-memory (v1) or BullMQ/SQS/RabbitMQ (later). Swapping the
// implementation is one wiring change, no business-logic edits — the upgrade path
// approved in Phase 2.
//
// Contract:
//   register(name, handler)                 -> void
//        handler(payload, ctx) where ctx = { onProgress(percent,message,phase), job }
//   enqueue(name, payload, opts)            -> { job, deduped }
//        opts = { dedupeKey?, maxAttempts? }
//   getJob(id)                              -> job | null
//   getJobByDedupeKey(key)                  -> job | null   (active jobs only)
//   on(event, listener)                     -> void         ('job:updated' emits a snapshot)
//   shutdown()                              -> Promise<void>
//
// Job statuses: 'pending' | 'running' | 'completed' | 'failed'.

export class JobQueue {
  // eslint-disable-next-line no-unused-vars
  register(name, handler) {
    throw new Error('JobQueue.register not implemented');
  }

  // eslint-disable-next-line no-unused-vars
  enqueue(name, payload, opts) {
    throw new Error('JobQueue.enqueue not implemented');
  }

  // eslint-disable-next-line no-unused-vars
  getJob(id) {
    throw new Error('JobQueue.getJob not implemented');
  }

  // eslint-disable-next-line no-unused-vars
  getJobByDedupeKey(key) {
    throw new Error('JobQueue.getJobByDedupeKey not implemented');
  }

  // eslint-disable-next-line no-unused-vars
  on(event, listener) {
    throw new Error('JobQueue.on not implemented');
  }

  async shutdown() {
    /* no-op by default */
  }
}

export default JobQueue;

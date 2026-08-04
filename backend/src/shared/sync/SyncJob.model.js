// SyncJob model.
// WHY: the InMemoryJobQueue holds RUNTIME state, but the UI needs to poll job status
// and jobs must survive a process restart as a record. This collection persists the
// lifecycle. A PARTIAL UNIQUE index on dedupeKey (only while pending/running) makes
// "one active sync per profile" a database-enforced guarantee — even under a race,
// Mongo rejects a second active job. A TTL index purges finished jobs after 30 days.
//
// Restart recovery: on boot, any doc still 'pending'/'running' (its in-memory job
// died with the old process) is flipped to 'failed' with reason 'server_restart', and
// its connection to 'error', so the user gets a Retry (the trade-off approved in P2).

import mongoose from 'mongoose';

const syncJobSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    platform: { type: String, required: true },
    type: { type: String, enum: ['sync'], default: 'sync' },
    status: {
      type: String,
      enum: ['pending', 'running', 'completed', 'failed'],
      default: 'pending',
      index: true,
    },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 3 },
    progress: {
      phase: { type: String, default: 'queued' },
      percent: { type: Number, default: 0 },
      message: { type: String, default: 'Queued' },
    },
    dedupeKey: { type: String, required: true },
    queueJobId: { type: String, default: null, index: true },
    triggeredBy: { type: String, enum: ['user', 'system'], default: 'user' },
    error: {
      code: { type: String, default: null },
      message: { type: String, default: null },
    },
    enqueuedAt: { type: Date, default: () => new Date() },
    startedAt: { type: Date, default: null },
    finishedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

syncJobSchema.index({ userId: 1, platform: 1, enqueuedAt: -1 });
// Only ONE active (pending/running) job per dedupeKey may exist.
syncJobSchema.index(
  { dedupeKey: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['pending', 'running'] } } },
);
// Auto-purge finished jobs 30 days after they finish.
syncJobSchema.index({ finishedAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

export const SyncJob = mongoose.model('SyncJob', syncJobSchema);
export default SyncJob;

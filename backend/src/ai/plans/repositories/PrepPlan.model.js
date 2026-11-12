// prep_plans — one ACTIVE preparation plan per (user, platform).
// WHY not fingerprint-keyed like ai_reports: a plan is durable USER data (it carries the
// user's progress), not a regenerable cache, so it is NOT TTL-expired. The
// analyticsFingerprint is recorded so the API can flag a plan as "stale" (built from an
// older analysis) and prompt a reassessment — without silently discarding the user's
// progress. Scoped by userId so a user can only ever read/write their own plan.
import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  platform: { type: String, required: true },
  profileHandle: { type: String, default: null },
  analyticsFingerprint: { type: String, required: true },
  source: { type: String, enum: ['ai', 'deterministic'], required: true },
  reason: { type: String, default: null },
  model: { type: String, default: null },
  plan: { type: mongoose.Schema.Types.Mixed, required: true },
  progress: {
    completedTaskIds: { type: [String], default: [] },
    completedMilestoneIds: { type: [String], default: [] },
    updatedAt: { type: Date, default: () => new Date() },
  },
}, { timestamps: true });

schema.index({ userId: 1, platform: 1 }, { unique: true });

export const PrepPlan = mongoose.model('PrepPlan', schema);
export default PrepPlan;

// ai_reports — SHARED collection with a platform field (canonical envelope, Phase 3).
// Fingerprint-keyed: a report is valid only while it matches the analytics fingerprint
// it was generated from. TTL auto-expires stale reports (default 24h).
import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  platform: { type: String, required: true },
  analyticsFingerprint: { type: String, required: true },
  source: { type: String, enum: ['ai', 'deterministic'], required: true },
  model: { type: String, default: null },
  report: { type: mongoose.Schema.Types.Mixed, required: true },
  createdAt: { type: Date, default: () => new Date() },
}, { timestamps: false });
schema.index({ userId: 1, platform: 1 });
schema.index({ userId: 1, platform: 1, analyticsFingerprint: 1 });
// TTL: expire reports 24h after creation (value from config at boot is informational;
// the index uses a fixed 24h — regenerable data, safe to drop).
schema.index({ createdAt: 1 }, { expireAfterSeconds: 24 * 60 * 60 });
export const AiReport = mongoose.model('AiReport', schema);
export default AiReport;

// leetcode_snapshots — one lightweight row per user per day (Phase 3 §6).
// PERMANENT retention (no TTL): this is the only historical record, so it must not be
// auto-purged. Daily upsert keyed by (userId, date) keeps it small (~1 row/day).
import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true }, // 'YYYY-MM-DD'
  data: { type: mongoose.Schema.Types.Mixed, required: true }, // buildSnapshot() output
}, { timestamps: true });
schema.index({ userId: 1, date: 1 }, { unique: true });
export const LeetcodeSnapshots = mongoose.model('LeetcodeSnapshots', schema);
export default LeetcodeSnapshots;

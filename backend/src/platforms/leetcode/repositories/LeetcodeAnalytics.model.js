// leetcode_analytics — one current document per user (read-optimized). Uses Mixed
// sub-objects because the analytics shape is owned by the pure engine, not the DB.
import mongoose from 'mongoose';
const schema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    connectionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Connection', default: null },
    analyticsFingerprint: { type: String, index: true, default: null },
    data: { type: mongoose.Schema.Types.Mixed, required: true }, // full AnalyticsResult
    computedAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true },
);
export const LeetcodeAnalytics = mongoose.model('LeetcodeAnalytics', schema);
export default LeetcodeAnalytics;

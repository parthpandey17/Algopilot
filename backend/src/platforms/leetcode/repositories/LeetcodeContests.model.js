// leetcode_contests — separate per-platform collection (Phase 3 decision).
import mongoose from 'mongoose';
const schema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    data: { type: mongoose.Schema.Types.Mixed, required: true }, // { contests[], trends }
    computedAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true },
);
export const LeetcodeContests = mongoose.model('LeetcodeContests', schema);
export default LeetcodeContests;

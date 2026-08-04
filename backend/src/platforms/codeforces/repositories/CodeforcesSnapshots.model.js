// codeforces_snapshots — one lightweight row per user per day. Permanent retention.
import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true },
  data: { type: mongoose.Schema.Types.Mixed, required: true },
}, { timestamps: true });
schema.index({ userId: 1, date: 1 }, { unique: true });
export const CodeforcesSnapshots = mongoose.model('CodeforcesSnapshots', schema);
export default CodeforcesSnapshots;

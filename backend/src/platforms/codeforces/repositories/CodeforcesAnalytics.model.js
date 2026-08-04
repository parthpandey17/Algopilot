import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  connectionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Connection', default: null },
  analyticsFingerprint: { type: String, index: true, default: null },
  data: { type: mongoose.Schema.Types.Mixed, required: true },
  computedAt: { type: Date, default: () => new Date() },
}, { timestamps: true });
export const CodeforcesAnalytics = mongoose.model('CodeforcesAnalytics', schema);
export default CodeforcesAnalytics;

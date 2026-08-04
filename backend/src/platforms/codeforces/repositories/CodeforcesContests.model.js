import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  data: { type: mongoose.Schema.Types.Mixed, required: true },
  computedAt: { type: Date, default: () => new Date() },
}, { timestamps: true });
export const CodeforcesContests = mongoose.model('CodeforcesContests', schema);
export default CodeforcesContests;

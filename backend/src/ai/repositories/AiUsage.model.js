// ai_usage — per-user, per-month token accounting for the monthly budget guard.
import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  month: { type: String, required: true }, // 'YYYY-MM'
  promptTokens: { type: Number, default: 0 },
  completionTokens: { type: Number, default: 0 },
  requests: { type: Number, default: 0 },
}, { timestamps: true });
schema.index({ userId: 1, month: 1 }, { unique: true });
export const AiUsage = mongoose.model('AiUsage', schema);
export default AiUsage;

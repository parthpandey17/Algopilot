// chat_conversations — one conversation per (user, platform).
// WHY scoped this way: chat is personalized to ONE analyzed profile, so a user's
// LeetCode and Codeforces mentors are separate threads and can never cross-contaminate.
// Messages are capped (see repository) so a thread can't grow unbounded. userId scoping
// guarantees a user only ever reads/writes their own history.
import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true },
  intent: { type: String, default: null },
  source: { type: String, default: null }, // 'ai' | 'deterministic' | null (user)
  createdAt: { type: Date, default: () => new Date() },
}, { _id: false });

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  platform: { type: String, required: true },
  messages: { type: [messageSchema], default: [] },
}, { timestamps: true });

schema.index({ userId: 1, platform: 1 }, { unique: true });

export const ChatConversation = mongoose.model('ChatConversation', schema);
export default ChatConversation;

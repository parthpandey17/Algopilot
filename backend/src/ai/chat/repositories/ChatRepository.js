// ChatRepository — owns chat_conversations. Appends messages and keeps only the most
// recent N (durable history without unbounded growth).
import { ChatConversation } from './ChatConversation.model.js';

const MAX_MESSAGES = 60;

export class ChatRepository {
  async get(userId, platform) {
    const doc = await ChatConversation.findOne({ userId, platform });
    return doc ? doc.toObject() : null;
  }

  async append(userId, platform, messages = []) {
    const doc = await ChatConversation.findOneAndUpdate(
      { userId, platform },
      { $push: { messages: { $each: messages, $slice: -MAX_MESSAGES } } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    return doc.toObject();
  }

  async clear(userId, platform) {
    await ChatConversation.findOneAndUpdate({ userId, platform }, { $set: { messages: [] } }, { upsert: true });
  }
}

export const chatRepository = new ChatRepository();
export default chatRepository;

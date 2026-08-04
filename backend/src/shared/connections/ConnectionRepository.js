// ConnectionRepository — the only place that queries the connections collection.
import { Connection } from './Connection.model.js';

export class ConnectionRepository {
  async findByUserAndPlatform(userId, platform) {
    return Connection.findOne({ userId, platform });
  }

  async listByUser(userId) {
    return Connection.find({ userId }).sort({ platform: 1 });
  }

  // Idempotent connect: create or update the single (user, platform) document.
  async upsert(userId, platform, data) {
    return Connection.findOneAndUpdate(
      { userId, platform },
      { $set: { userId, platform, ...data } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }

  async update(userId, platform, patch) {
    return Connection.findOneAndUpdate({ userId, platform }, { $set: patch }, { new: true });
  }

  async deleteByUserAndPlatform(userId, platform) {
    return Connection.findOneAndDelete({ userId, platform });
  }

  // Restart recovery: flip connections whose sync was interrupted to "error".
  async markErrorByIds(ids, lastError) {
    if (!ids.length) return { modifiedCount: 0 };
    return Connection.updateMany({ _id: { $in: ids } }, { $set: { status: 'error', lastError } });
  }
}

export const connectionRepository = new ConnectionRepository();
export default connectionRepository;

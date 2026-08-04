// LeetcodeRepository — owns the leetcode_analytics + leetcode_contests collections.
import { LeetcodeAnalytics } from './LeetcodeAnalytics.model.js';
import { LeetcodeContests } from './LeetcodeContests.model.js';
import { LeetcodeSnapshots } from './LeetcodeSnapshots.model.js';

export class LeetcodeRepository {
  async saveAnalytics(userId, connectionId, analytics) {
    return LeetcodeAnalytics.findOneAndUpdate(
      { userId },
      { $set: { userId, connectionId, analyticsFingerprint: analytics.analyticsFingerprint, data: analytics, computedAt: new Date() } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }
  async getAnalytics(userId) {
    const doc = await LeetcodeAnalytics.findOne({ userId });
    return doc?.data ?? null;
  }
  async saveContests(userId, contests) {
    return LeetcodeContests.findOneAndUpdate(
      { userId },
      { $set: { userId, data: contests, computedAt: new Date() } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }
  async getContests(userId) {
    const doc = await LeetcodeContests.findOne({ userId });
    return doc?.data ?? null;
  }
  // Daily snapshot: one row per (user, day). Idempotent within a day (re-sync overwrites).
  async saveSnapshot(userId, date, snapshot) {
    return LeetcodeSnapshots.findOneAndUpdate(
      { userId, date },
      { $set: { userId, date, data: snapshot } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }
  async getSnapshots(userId, limit = 90) {
    const docs = await LeetcodeSnapshots.find({ userId }).sort({ date: -1 }).limit(limit);
    return docs.map((d) => ({ date: d.date, ...d.data })).reverse(); // chronological
  }
  async purge(userId) {
    await Promise.all([
      LeetcodeAnalytics.deleteOne({ userId }),
      LeetcodeContests.deleteOne({ userId }),
      LeetcodeSnapshots.deleteMany({ userId }),
    ]);
  }
}
export const leetcodeRepository = new LeetcodeRepository();
export default leetcodeRepository;

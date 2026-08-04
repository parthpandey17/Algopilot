import { CodeforcesAnalytics } from './CodeforcesAnalytics.model.js';
import { CodeforcesContests } from './CodeforcesContests.model.js';
import { CodeforcesSnapshots } from './CodeforcesSnapshots.model.js';
export class CodeforcesRepository {
  async saveAnalytics(userId, connectionId, analytics) {
    return CodeforcesAnalytics.findOneAndUpdate({ userId },
      { $set: { userId, connectionId, analyticsFingerprint: analytics.analyticsFingerprint, data: analytics, computedAt: new Date() } },
      { new: true, upsert: true, setDefaultsOnInsert: true });
  }
  async getAnalytics(userId) { const d = await CodeforcesAnalytics.findOne({ userId }); return d?.data ?? null; }
  async saveContests(userId, contests) {
    return CodeforcesContests.findOneAndUpdate({ userId },
      { $set: { userId, data: contests, computedAt: new Date() } },
      { new: true, upsert: true, setDefaultsOnInsert: true });
  }
  async getContests(userId) { const d = await CodeforcesContests.findOne({ userId }); return d?.data ?? null; }
  async saveSnapshot(userId, date, snapshot) {
    return CodeforcesSnapshots.findOneAndUpdate({ userId, date },
      { $set: { userId, date, data: snapshot } },
      { new: true, upsert: true, setDefaultsOnInsert: true });
  }
  async getSnapshots(userId, limit = 90) {
    const docs = await CodeforcesSnapshots.find({ userId }).sort({ date: -1 }).limit(limit);
    return docs.map((d) => ({ date: d.date, ...d.data })).reverse();
  }
  async purge(userId) {
    await Promise.all([
      CodeforcesAnalytics.deleteOne({ userId }),
      CodeforcesContests.deleteOne({ userId }),
      CodeforcesSnapshots.deleteMany({ userId }),
    ]);
  }
}
export const codeforcesRepository = new CodeforcesRepository();
export default codeforcesRepository;

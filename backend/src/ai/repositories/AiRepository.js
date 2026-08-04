// AiRepository — owns ai_reports + ai_usage.
import { AiReport } from './AiReport.model.js';
import { AiUsage } from './AiUsage.model.js';

export class AiRepository {
  async findReport(userId, platform, fingerprint) {
    const doc = await AiReport.findOne({ userId, platform, analyticsFingerprint: fingerprint });
    return doc?.report ? { ...doc.report, cached: true } : null;
  }
  async saveReport(userId, platform, fingerprint, source, model, report) {
    // Replace any prior report for this (user, platform) so only the latest is stored.
    await AiReport.deleteMany({ userId, platform });
    return AiReport.create({ userId, platform, analyticsFingerprint: fingerprint, source, model, report });
  }
  async getMonthlyTokens(userId, month) {
    const doc = await AiUsage.findOne({ userId, month });
    return doc ? doc.promptTokens + doc.completionTokens : 0;
  }
  async recordUsage(userId, month, promptTokens, completionTokens) {
    return AiUsage.findOneAndUpdate(
      { userId, month },
      { $inc: { promptTokens, completionTokens, requests: 1 } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }
}
export const aiRepository = new AiRepository();
export default aiRepository;

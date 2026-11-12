// PlanRepository — owns prep_plans. One active plan per (user, platform): an upsert
// replaces the prior plan in place so progress/version don't accumulate stale rows.
import { PrepPlan } from './PrepPlan.model.js';

export class PlanRepository {
  async find(userId, platform) {
    const doc = await PrepPlan.findOne({ userId, platform });
    return doc ? doc.toObject() : null;
  }

  async save(userId, platform, { profileHandle, analyticsFingerprint, source, reason, model, plan, progress }) {
    const update = {
      profileHandle, analyticsFingerprint, source, reason: reason ?? null, model: model ?? null, plan,
      progress: progress ?? { completedTaskIds: [], completedMilestoneIds: [], updatedAt: new Date() },
    };
    const doc = await PrepPlan.findOneAndUpdate(
      { userId, platform }, { $set: update },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    return doc.toObject();
  }

  async setProgress(userId, platform, progress) {
    const doc = await PrepPlan.findOneAndUpdate(
      { userId, platform },
      { $set: { progress: { ...progress, updatedAt: new Date() } } },
      { new: true },
    );
    return doc ? doc.toObject() : null;
  }

  async remove(userId, platform) {
    await PrepPlan.deleteOne({ userId, platform });
  }
}

export const planRepository = new PlanRepository();
export default planRepository;

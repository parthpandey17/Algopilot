// SyncJobRepository — encapsulates sync-job persistence + restart recovery.
import { SyncJob } from './SyncJob.model.js';

export class SyncJobRepository {
  async create(data) {
    return SyncJob.create(data);
  }

  async findByQueueJobId(queueJobId) {
    return SyncJob.findOne({ queueJobId });
  }

  async updateByQueueJobId(queueJobId, patch) {
    return SyncJob.findOneAndUpdate({ queueJobId }, { $set: patch }, { new: true });
  }

  async findLatest(userId, platform) {
    return SyncJob.findOne({ userId, platform }).sort({ enqueuedAt: -1 });
  }

  async findActive(userId, platform) {
    return SyncJob.findOne({ userId, platform, status: { $in: ['pending', 'running'] } });
  }

  // Restart recovery: return the userIds/platforms of interrupted jobs after marking
  // them failed, so the caller can flip the matching connections to "error".
  async markOrphanedFailed() {
    const orphans = await SyncJob.find({ status: { $in: ['pending', 'running'] } }).select('_id userId platform');
    if (!orphans.length) return { count: 0, orphans: [] };
    await SyncJob.updateMany(
      { _id: { $in: orphans.map((o) => o._id) } },
      {
        $set: {
          status: 'failed',
          error: { code: 'server_restart', message: 'Server restarted while the sync was running' },
          finishedAt: new Date(),
        },
      },
    );
    return { count: orphans.length, orphans };
  }
}

export const syncJobRepository = new SyncJobRepository();
export default syncJobRepository;

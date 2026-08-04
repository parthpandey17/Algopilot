// Sync worker — connects the generic job queue to the platform pipeline.
// WHY two responsibilities, cleanly split:
//   1) HANDLER: the actual work for a 'platform:sync' job — resolve the adapter and
//      run fetchRaw -> normalize -> computeAnalytics -> save, reporting progress. On
//      success it updates the connection (status=connected, lastSyncedAt, fingerprint).
//   2) MIRROR: a listener on the queue's 'job:updated' events that persists the job's
//      lifecycle (status/progress/attempts/error) into the SyncJob document, which is
//      what the UI polls and what restart recovery inspects.
// Keeping domain work (handler) separate from observability (mirror) avoids tangled
// double-writes and makes each independently testable.
//
// Restart recovery runs at boot (recoverInterruptedJobs): persisted jobs left
// 'running'/'pending' by a crashed process are marked failed + their connections set
// to error, so the user can retry manually.

import { logger } from '../logger/index.js';
import { SYNC_JOB_NAME } from './SyncService.js';

export function registerSyncWorker({ jobQueue, registry, connectionRepo, syncJobRepo }) {
  // ---- 1) HANDLER ----
  jobQueue.register(SYNC_JOB_NAME, async (payload, { onProgress }) => {
    const { userId, platform, identifier } = payload;
    const adapter = registry.getPlatform(platform);
    if (!adapter) throw Object.assign(new Error(`Platform "${platform}" not registered`), { code: 'PLATFORM_MISSING' });

    onProgress(20, 'Fetching profile', 'fetch');
    const raw = await adapter.fetchRaw(identifier);

    onProgress(40, 'Normalizing data', 'normalize');
    const normalized = adapter.normalize(raw);

    onProgress(60, 'Computing analytics', 'analyze');
    const analytics = adapter.computeAnalytics(normalized);

    onProgress(80, 'Saving results', 'persist');
    const connection = await connectionRepo.findByUserAndPlatform(userId, platform);
    await adapter.save({ userId, connectionId: connection?.id ?? null }, analytics);

    // Domain update on success: mark the connection healthy + record the fingerprint
    // (used to gate AI regeneration later).
    await connectionRepo.update(userId, platform, {
      status: 'connected',
      lastSyncedAt: new Date(),
      analyticsFingerprint: analytics.analyticsFingerprint ?? null,
      lastError: { code: null, message: null, at: null },
    });

    onProgress(100, 'Done', 'done');
    return { ok: true, fingerprint: analytics.analyticsFingerprint ?? null };
  });

  // ---- 2) MIRROR ----
  jobQueue.on('job:updated', (job) => {
    if (job.name !== SYNC_JOB_NAME) return;
    const patch = {
      status: job.status,
      attempts: job.attempts,
      progress: job.progress,
      error: job.error ? { code: job.error.code, message: job.error.message } : { code: null, message: null },
    };
    if (job.status === 'running' && !patch.startedAt) patch.startedAt = new Date();
    if (job.status === 'completed' || job.status === 'failed') patch.finishedAt = new Date();

    // Persist the job record (observability + polling).
    syncJobRepo.updateByQueueJobId(job.id, patch).catch((err) =>
      logger.error({ err, jobId: job.id }, 'Failed to mirror sync job status'),
    );

    // On permanent failure, flip the connection to "error" with the reason so the UI
    // shows a Retry. (Success is handled inside the HANDLER above.)
    if (job.status === 'failed') {
      syncJobRepo
        .findByQueueJobId(job.id)
        .then((doc) => {
          if (!doc) return;
          return connectionRepo.update(doc.userId, doc.platform, {
            status: 'error',
            lastError: { code: job.error?.code ?? 'SYNC_FAILED', message: job.error?.message ?? 'Sync failed', at: new Date() },
          });
        })
        .catch((err) => logger.error({ err, jobId: job.id }, 'Failed to flip connection to error'));
    }
  });
}

// Boot-time restart recovery. Safe no-op when there's no DB configured.
export async function recoverInterruptedJobs({ syncJobRepo, connectionRepo }) {
  try {
    const { count, orphans } = await syncJobRepo.markOrphanedFailed();
    if (count > 0) {
      // Flip each affected connection to "error" by (userId, platform) so the UI
      // offers a Retry. Done per-orphan because a connection is keyed by that pair.
      await Promise.all(
        orphans.map((o) =>
          connectionRepo.update(o.userId, o.platform, {
            status: 'error',
            lastError: { code: 'server_restart', message: 'Sync interrupted by a server restart', at: new Date() },
          }),
        ),
      );
      logger.warn({ count }, 'Recovered interrupted sync jobs (marked failed)');
    }
    return count;
  } catch (err) {
    logger.error({ err }, 'Restart recovery failed');
    return 0;
  }
}

export default registerSyncWorker;

// SyncService — orchestrates connect / refresh / disconnect / status.
// WHY dependency-injected: repos, the job queue, the registry, and the cache are
// passed in, so the whole engine is unit-testable with fakes + a real InMemoryJobQueue
// (no database). The service NEVER does the actual fetching — it validates, records a
// connection, and enqueues a background job (returns 202-style immediately). This is
// what keeps connect fast and resilient to slow/flaky judge APIs.

import { NotFoundError, ValidationError, ConflictError } from '../errors/AppError.js';

export const SYNC_JOB_NAME = 'platform:sync';

export class SyncService {
  constructor({ registry, connectionRepo, syncJobRepo, jobQueue, cache = null }) {
    this.registry = registry;
    this.connectionRepo = connectionRepo;
    this.syncJobRepo = syncJobRepo;
    this.jobQueue = jobQueue;
    this.cache = cache;
  }

  _adapterOrThrow(platform) {
    const adapter = this.registry.getPlatform(platform);
    if (!adapter) throw new NotFoundError(`Platform "${platform}" is not available`);
    return adapter;
  }

  _dedupeKey(userId, platform) {
    return `sync:${platform}:${userId}`;
  }

  // Enqueue a sync and persist its SyncJob record. Idempotent: if a job is already
  // active for this profile, the queue returns the existing one (no duplicate).
  async _enqueueSync(userId, platform, identifier, triggeredBy) {
    const dedupeKey = this._dedupeKey(userId, platform);
    const { job, deduped } = this.jobQueue.enqueue(
      SYNC_JOB_NAME,
      { userId: String(userId), platform, identifier },
      { dedupeKey },
    );

    if (deduped) {
      const existing = await this.syncJobRepo.findByQueueJobId(job.id);
      return existing ?? (await this.syncJobRepo.findActive(userId, platform));
    }

    return this.syncJobRepo.create({
      userId,
      platform,
      status: 'pending',
      attempts: 0,
      maxAttempts: job.maxAttempts,
      progress: { phase: 'queued', percent: 0, message: 'Queued' },
      dedupeKey,
      queueJobId: job.id,
      triggeredBy,
    });
  }

  async connect(userId, platform, identifier) {
    const adapter = this._adapterOrThrow(platform);

    // Fast, format-only validation now. Remote existence is verified during the sync
    // job (a bad handle makes the job fail and flips the connection to "error"),
    // keeping connect non-blocking. Documented trade-off vs a synchronous 404.
    const check = adapter.validateIdentifier(identifier);
    if (!check.valid) throw new ValidationError(check.error || 'Invalid identifier');
    const normalizedId = check.normalizedId ?? identifier;

    const connection = await this.connectionRepo.upsert(userId, platform, {
      identifier: normalizedId,
      status: 'syncing',
      lastError: { code: null, message: null, at: null },
    });

    const job = await this._enqueueSync(userId, platform, normalizedId, 'user');
    return { connection, job };
  }

  async refresh(userId, platform) {
    this._adapterOrThrow(platform);
    const connection = await this.connectionRepo.findByUserAndPlatform(userId, platform);
    if (!connection) throw new NotFoundError(`No ${platform} connection to refresh`);

    // Invalidate cached analytics so reads recompute after the sync completes.
    if (this.cache) await this.cache.delByPrefix(`analytics:${platform}:${userId}`);

    await this.connectionRepo.update(userId, platform, { status: 'syncing' });
    const job = await this._enqueueSync(userId, platform, connection.identifier, 'user');
    return { connection, job };
  }

  async disconnect(userId, platform) {
    const adapter = this._adapterOrThrow(platform);
    const connection = await this.connectionRepo.findByUserAndPlatform(userId, platform);
    if (!connection) throw new NotFoundError(`No ${platform} connection to disconnect`);

    // Purge this platform's data in isolation (adapter owns its collections; default
    // no-op until Stage 8.5+). Then remove the connection itself + its cache.
    await adapter.purge({ userId, connectionId: connection.id });
    if (this.cache) await this.cache.delByPrefix(`analytics:${platform}:${userId}`);
    await this.connectionRepo.deleteByUserAndPlatform(userId, platform);
    return { success: true };
  }

  async listConnections(userId) {
    return this.connectionRepo.listByUser(userId);
  }

  async getSyncStatus(userId, platform) {
    this._adapterOrThrow(platform);
    const job = await this.syncJobRepo.findLatest(userId, platform);
    if (!job) throw new NotFoundError('No sync has been run for this platform yet');
    return job;
  }
}

export default SyncService;

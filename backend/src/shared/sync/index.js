// Sync composition — wires the real repos/queue/registry into a SyncService singleton
// and registers the worker. This is the ONLY place these concretes meet; controllers
// import `syncService`. Registering platform adapters happens in their own modules
// (Stage 8.5+); this file just wires the engine.
import { SyncService } from './SyncService.js';
import { registerSyncWorker, recoverInterruptedJobs } from './syncWorker.js';
import { connectionRepository } from '../connections/ConnectionRepository.js';
import { syncJobRepository } from './SyncJobRepository.js';
import { jobQueue } from '../jobs/index.js';
import { cache } from '../cache/index.js';
import * as registry from '../../platforms/registry.js';

export const syncService = new SyncService({
  registry,
  connectionRepo: connectionRepository,
  syncJobRepo: syncJobRepository,
  jobQueue,
  cache,
});

// Register the queue handler + status mirror once at import time.
registerSyncWorker({ jobQueue, registry, connectionRepo: connectionRepository, syncJobRepo: syncJobRepository });

// Exposed for the server bootstrap to run before accepting traffic.
export async function runRestartRecovery() {
  return recoverInterruptedJobs({ syncJobRepo: syncJobRepository, connectionRepo: connectionRepository });
}

export { SYNC_JOB_NAME } from './SyncService.js';
export default syncService;

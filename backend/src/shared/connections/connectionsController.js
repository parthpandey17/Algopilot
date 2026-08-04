// Connections controller — thin HTTP glue over SyncService. Identity comes from the
// verified token (req.user.id); the client never supplies a userId.
import { syncService } from '../sync/index.js';

export async function listConnections(req, res, next) {
  try {
    const items = await syncService.listConnections(req.user.id);
    res.json({ data: items.map((c) => c.toJSON()) });
  } catch (err) { next(err); }
}

export async function connect(req, res, next) {
  try {
    const { connection, job } = await syncService.connect(req.user.id, req.params.platform, req.body.identifier);
    res.status(202).json({
      data: {
        connection: connection.toJSON(),
        job: { id: job.queueJobId ?? job.id, status: job.status, progress: job.progress },
      },
    });
  } catch (err) { next(err); }
}

export async function refresh(req, res, next) {
  try {
    const { connection, job } = await syncService.refresh(req.user.id, req.params.platform);
    res.status(202).json({
      data: {
        connection: connection.toJSON(),
        job: { id: job.queueJobId ?? job.id, status: job.status, progress: job.progress },
      },
    });
  } catch (err) { next(err); }
}

export async function disconnect(req, res, next) {
  try {
    const result = await syncService.disconnect(req.user.id, req.params.platform);
    res.json({ data: result });
  } catch (err) { next(err); }
}

export async function syncStatus(req, res, next) {
  try {
    const job = await syncService.getSyncStatus(req.user.id, req.params.platform);
    res.json({
      data: {
        status: job.status,
        progress: job.progress,
        attempts: job.attempts,
        error: job.error?.code ? job.error : null,
        startedAt: job.startedAt,
        finishedAt: job.finishedAt,
      },
    });
  } catch (err) { next(err); }
}

// Sync engine lifecycle tests — the connect/pipeline/persist machinery, driven with a
// fake adapter + fake repos + a REAL in-memory job queue (no DB, no network).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SyncService } from '../src/shared/sync/SyncService.js';
import { registerSyncWorker, recoverInterruptedJobs } from '../src/shared/sync/syncWorker.js';
import { InMemoryJobQueue } from '../src/shared/jobs/InMemoryJobQueue.js';
import { PlatformAdapter } from '../src/platforms/PlatformAdapter.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class FakeAdapter extends PlatformAdapter {
  constructor({ failFetch = false } = {}) { super(); this._fail = failFetch; this.saved = null; this.fetchCount = 0; }
  get key() { return 'mock'; }
  get displayName() { return 'Mock'; }
  validateIdentifier(id) { return /^[a-z0-9_]{1,20}$/i.test(id) ? { valid: true, normalizedId: id.toLowerCase() } : { valid: false, error: 'bad' }; }
  async fetchRaw(id) { this.fetchCount++; if (this._fail) throw Object.assign(new Error('judge 404'), { code: 'UPSTREAM' }); return { id, n: 3 }; }
  normalize(raw) { return { handle: raw.id, solved: raw.n }; }
  computeAnalytics(n) { return { solved: n.solved, analyticsFingerprint: 'fp_' + n.solved }; }
  async save(_ctx, result) { this.saved = result; }
}

function harness(opts = {}) {
  const adapter = new FakeAdapter(opts);
  const registry = { getPlatform: (k) => (k === 'mock' ? adapter : null) };
  const conns = new Map();
  const connRepo = {
    key: (u, p) => u + ':' + p,
    async findByUserAndPlatform(u, p) { return conns.get(this.key(u, p)) ?? null; },
    async listByUser(u) { return [...conns.values()].filter((c) => c.userId === u); },
    async upsert(u, p, d) { const cur = conns.get(this.key(u, p)) ?? {}; const c = { userId: u, platform: p, id: 'c1', ...cur, ...d, toJSON() { return this; } }; conns.set(this.key(u, p), c); return c; },
    async update(u, p, patch) { const c = conns.get(this.key(u, p)); if (c) Object.assign(c, patch); return c; },
    async deleteByUserAndPlatform(u, p) { return conns.delete(this.key(u, p)); },
  };
  const jobs = [];
  const byQ = new Map();
  let seq = 0;
  const jobRepo = {
    all: jobs,
    async create(d) { const j = { _id: 'sj' + ++seq, ...d }; byQ.set(d.queueJobId, j); jobs.push(j); return j; },
    async findByQueueJobId(q) { return byQ.get(q) ?? null; },
    async updateByQueueJobId(q, patch) { const j = byQ.get(q); if (j) Object.assign(j, patch); return j; },
    async findLatest(u, p) { return [...jobs].reverse().find((j) => j.userId === u && j.platform === p) ?? null; },
    async findActive(u, p) { return jobs.find((j) => j.userId === u && j.platform === p && ['pending', 'running'].includes(j.status)) ?? null; },
    async markOrphanedFailed() { const o = jobs.filter((j) => ['pending', 'running'].includes(j.status)); o.forEach((j) => { j.status = 'failed'; j.error = { code: 'server_restart' }; }); return { count: o.length, orphans: o.map((j) => ({ _id: j._id, userId: j.userId, platform: j.platform })) }; },
  };
  const q = new InMemoryJobQueue({ concurrency: 1, defaultMaxAttempts: 3, baseBackoffMs: 15, maxBackoffMs: 40 });
  registerSyncWorker({ jobQueue: q, registry, connectionRepo: connRepo, syncJobRepo: jobRepo });
  const svc = new SyncService({ registry, connectionRepo: connRepo, syncJobRepo: jobRepo, jobQueue: q });
  return { adapter, connRepo, jobRepo, svc };
}

test('connect runs the pipeline and marks the connection connected', async () => {
  const { adapter, connRepo, svc } = harness();
  const { connection, job } = await svc.connect('u1', 'mock', 'Alice_01');
  assert.equal(connection.status, 'syncing');
  assert.equal(job.status, 'pending');
  await sleep(120);
  const c = await connRepo.findByUserAndPlatform('u1', 'mock');
  assert.equal(adapter.fetchCount, 1);
  assert.equal(adapter.saved.analyticsFingerprint, 'fp_3');
  assert.equal(c.status, 'connected');
  assert.equal(c.analyticsFingerprint, 'fp_3');
  const st = await svc.getSyncStatus('u1', 'mock');
  assert.equal(st.status, 'completed');
});

test('invalid identifier and unknown platform are rejected synchronously', async () => {
  const { svc } = harness();
  await assert.rejects(() => svc.connect('u1', 'mock', 'bad id!!'), /VALIDATION|Invalid/i);
  await assert.rejects(() => svc.connect('u1', 'nope', 'x'), /NOT_FOUND|not available/i);
});

test('concurrent connects dedupe to a single job', async () => {
  const { svc } = harness();
  const a = await svc.connect('u2', 'mock', 'bob');
  const b = await svc.connect('u2', 'mock', 'bob');
  assert.equal(a.job.queueJobId, b.job.queueJobId);
  await sleep(120);
});

test('fetch failure retries then fails the job + errors the connection', async () => {
  const { adapter, connRepo, svc } = harness({ failFetch: true });
  await svc.connect('u3', 'mock', 'carol');
  await sleep(300);
  assert.equal(adapter.fetchCount, 3); // maxAttempts
  const st = await svc.getSyncStatus('u3', 'mock');
  assert.equal(st.status, 'failed');
  const c = await connRepo.findByUserAndPlatform('u3', 'mock');
  assert.equal(c.status, 'error');
  assert.ok(c.lastError.code);
});

test('restart recovery fails orphaned jobs and errors their connections', async () => {
  const { connRepo, jobRepo } = harness();
  await connRepo.upsert('u4', 'mock', { identifier: 'dan', status: 'syncing' });
  jobRepo.all.push({ _id: 'sjX', userId: 'u4', platform: 'mock', status: 'running', queueJobId: 'qX' });
  const n = await recoverInterruptedJobs({ syncJobRepo: jobRepo, connectionRepo: connRepo });
  assert.equal(n, 1);
  assert.equal((await connRepo.findByUserAndPlatform('u4', 'mock')).status, 'error');
});

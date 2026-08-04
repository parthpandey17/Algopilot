// AI layer tests — the grounding guardrail and every fallback path, with fake provider
// + fake repo (no network/DB/key). Proves "AI narrates, engine computes".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AiService } from '../src/ai/AiService.js';
import { AiRateLimiter } from '../src/ai/rateLimiter.js';
import { validateAiProse } from '../src/ai/grounding.js';
import { buildBaseReport } from '../src/ai/deterministic.js';

const evidencePack = {
  platform: 'codeforces', level: 'pupil-specialist', currentRating: 1500,
  weakItems: [
    { tag: 'graphs', weaknessRank: 1, confidence: 37, weaknessScore: 66, detectors: ['CD2', 'CD7'], metrics: { count: 2, accuracy: 0.25, avgRating: 1600, maxSolvedRating: 1600, recencyDays: 60 } },
    { tag: 'dp', weaknessRank: 2, confidence: 47, weaknessScore: 53, detectors: ['CD4'], metrics: { count: 2, accuracy: 1, avgRating: 1450, maxSolvedRating: 1500, recencyDays: 200 } },
  ],
  strongItems: ['greedy', 'implementation'],
  zones: { comfort: { min: 800, max: 1500 }, stretch: { min: 1500, max: 1700 }, impossible: null },
};
const analytics = { analyticsFingerprint: 'sha256:abc' };
const adapter = { async readAnalytics() { return analytics; }, buildEvidencePack() { return evidencePack; } };
const registry = { getPlatform: (k) => (k === 'codeforces' ? adapter : null) };

function repo() {
  return {
    _r: new Map(), _t: new Map(),
    async findReport(u, p, fp) { return this._r.get(`${u}:${p}:${fp}`) ?? null; },
    async saveReport(u, p, fp, s, m, r) { this._r.clear(); this._r.set(`${u}:${p}:${fp}`, { ...r, cached: true }); },
    async getMonthlyTokens(u, mo) { return this._t.get(`${u}:${mo}`) ?? 0; },
    async recordUsage(u, mo, pt, ct) { this._t.set(`${u}:${mo}`, (this._t.get(`${u}:${mo}`) ?? 0) + pt + ct); },
  };
}
const cfg = (over = {}) => ({ enabled: true, model: 'gpt-4o-mini', maxTokens: 100, temperature: 0.3, monthlyTokenBudgetPerUser: 100000, dailyRequestLimit: 20, ...over });
const goodProvider = { async generate() { return { text: JSON.stringify({ summary: 'Strong in greedy and implementation. Prioritise graphs and dp.', perFocus: { graphs: 'Graphs: low accuracy — drill BFS/DFS.', dp: 'DP: revisit classics.' }, actionPlan: ['Step 1 graphs', 'Step 2 dp', 'Step 3 mix'] }), usage: { promptTokens: 300, completionTokens: 150 } }; } };

test('grounding validator: accepts grounded prose, rejects fabrications', () => {
  const base = buildBaseReport(evidencePack);
  assert.ok(validateAiProse({ summary: 'Focus on graphs and dp.', perFocus: { graphs: 'x', dp: 'y' }, actionPlan: ['Step 1'] }, base).valid);
  assert.ok(!validateAiProse({ summary: 'You solved 999 problems.', perFocus: {}, actionPlan: [] }, base).valid);
  assert.ok(!validateAiProse({ summary: 'See https://evil.example', perFocus: {}, actionPlan: [] }, base).valid);
  assert.ok(!validateAiProse({ summary: 'ok', perFocus: { trees: 'nope' }, actionPlan: [] }, base).valid);
});

test('AI disabled -> deterministic report with real evidence numbers + resources', async () => {
  const svc = new AiService({ registry, aiRepo: repo(), provider: null, rateLimiter: new AiRateLimiter({ dailyLimit: 20 }), cfg: cfg({ enabled: false }) });
  const r = await svc.generateReport('u1', 'codeforces');
  assert.equal(r.source, 'deterministic');
  assert.equal(r.reason, 'ai_disabled');
  assert.equal(r.focusAreas[0].tag, 'graphs');
  assert.ok(r.focusAreas[0].resources.length > 0);
  assert.equal(r.focusAreas[0].metrics.accuracy, 0.25);
});

test('valid grounded AI -> source ai, numbers/resources preserved, tokens recorded', async () => {
  const rp = repo();
  const svc = new AiService({ registry, aiRepo: rp, provider: goodProvider, rateLimiter: new AiRateLimiter({ dailyLimit: 20 }), cfg: cfg() });
  const r = await svc.generateReport('u2', 'codeforces');
  assert.equal(r.source, 'ai');
  assert.ok(r.summary.includes('graphs'));
  assert.equal(r.focusAreas[0].metrics.accuracy, 0.25);
  assert.equal(await rp.getMonthlyTokens('u2', new Date().toISOString().slice(0, 7)), 450);
});

test('fingerprint cache: identical request served from cache', async () => {
  let calls = 0;
  const counting = { async generate() { calls++; return goodProvider.generate(); } };
  const svc = new AiService({ registry, aiRepo: repo(), provider: counting, rateLimiter: new AiRateLimiter({ dailyLimit: 20 }), cfg: cfg() });
  await svc.generateReport('u3', 'codeforces');
  const second = await svc.generateReport('u3', 'codeforces');
  assert.equal(calls, 1);
  assert.equal(second.cached, true);
});

test('ungrounded AI -> deterministic fallback with grounding reason', async () => {
  const bad = { async generate() { return { text: JSON.stringify({ summary: 'You solved 4242 problems at http://x.io', perFocus: {}, actionPlan: [] }), usage: { promptTokens: 100, completionTokens: 50 } }; } };
  const svc = new AiService({ registry, aiRepo: repo(), provider: bad, rateLimiter: new AiRateLimiter({ dailyLimit: 20 }), cfg: cfg() });
  const r = await svc.generateReport('u4', 'codeforces');
  assert.equal(r.source, 'deterministic');
  assert.ok(r.reason.startsWith('grounding_failed'));
});

test('provider outage / budget / rate limit all fall back to deterministic', async () => {
  const err = { async generate() { throw new Error('503'); } };
  let svc = new AiService({ registry, aiRepo: repo(), provider: err, rateLimiter: new AiRateLimiter({ dailyLimit: 20 }), cfg: cfg() });
  assert.equal((await svc.generateReport('u5', 'codeforces')).reason, 'ai_error');

  const rp = repo(); rp._t.set('u6:' + new Date().toISOString().slice(0, 7), 999999);
  svc = new AiService({ registry, aiRepo: rp, provider: goodProvider, rateLimiter: new AiRateLimiter({ dailyLimit: 20 }), cfg: cfg({ monthlyTokenBudgetPerUser: 200000 }) });
  assert.equal((await svc.generateReport('u6', 'codeforces')).reason, 'budget_exceeded');

  const rl = new AiRateLimiter({ dailyLimit: 1 });
  svc = new AiService({ registry, aiRepo: repo(), provider: goodProvider, rateLimiter: rl, cfg: cfg({ dailyRequestLimit: 1 }) });
  await svc.generateReport('u7', 'codeforces', { force: true });
  assert.equal((await svc.generateReport('u7', 'codeforces', { force: true })).reason, 'rate_limited');
});

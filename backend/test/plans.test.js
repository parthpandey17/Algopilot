// Preparation-plan tests — deterministic builder + PlanService (fake provider/repo, no
// network/DB/key). Proves the plan is grounded (AI can't add topics or invent numbers)
// and that every management operation (generate / customize / progress / stale) works.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AiRateLimiter } from '../src/ai/rateLimiter.js';
import { buildBaseReport } from '../src/ai/deterministic.js';
import { buildDeterministicPlan } from '../src/ai/plans/planBuilder.js';
import { validatePlanProse } from '../src/ai/plans/planValidator.js';
import { PlanService } from '../src/ai/plans/PlanService.js';

const evidencePack = {
  platform: 'codeforces', level: 'pupil-specialist', currentRating: 1500,
  weakItems: [
    { tag: 'graphs', weaknessRank: 1, confidence: 37, weaknessScore: 66, detectors: ['CD2', 'CD7'], metrics: { count: 2, accuracy: 0.25 } },
    { tag: 'dp', weaknessRank: 2, confidence: 47, weaknessScore: 53, detectors: ['CD4'], metrics: { count: 2 } },
    { tag: 'dfs and similar', weaknessRank: 3, confidence: 44, weaknessScore: 58, detectors: ['CD3'], metrics: {} },
  ],
  strongItems: ['greedy', 'implementation'], zones: {},
};
const base = buildBaseReport(evidencePack);

const analytics = () => ({ analyticsFingerprint: 'fp1', profile: { handle: 'tourist' } });
function makeRegistry(a) {
  const adapter = { async readAnalytics() { return a; }, buildEvidencePack() { return evidencePack; }, async readSnapshots() { return []; } };
  return { getPlatform: (k) => (k === 'codeforces' ? adapter : null) };
}
function planRepo() {
  return {
    store: new Map(), key: (u, p) => `${u}:${p}`,
    async find(u, p) { return this.store.get(this.key(u, p)) ?? null; },
    async save(u, p, doc) { const full = { userId: u, platform: p, ...doc, updatedAt: new Date() }; this.store.set(this.key(u, p), full); return full; },
    async setProgress(u, p, progress) { const d = this.store.get(this.key(u, p)); if (!d) return null; d.progress = { ...progress, updatedAt: new Date() }; return d; },
    async remove(u, p) { this.store.delete(this.key(u, p)); },
  };
}
function aiRepo() {
  return { _t: new Map(), async getMonthlyTokens(u, m) { return this._t.get(`${u}:${m}`) ?? 0; }, async recordUsage(u, m, pt, ct) { this._t.set(`${u}:${m}`, (this._t.get(`${u}:${m}`) ?? 0) + pt + ct); } };
}
const cfg = (o = {}) => ({ enabled: false, model: 'gpt-4o-mini', maxTokens: 700, planMaxTokens: 900, chatMaxTokens: 500, temperature: 0.4, monthlyTokenBudgetPerUser: 200000, dailyRequestLimit: 20, ...o });
const svc = (over = {}) => new PlanService({ registry: makeRegistry(analytics()), planRepo: planRepo(), provider: null, rateLimiter: new AiRateLimiter({ dailyLimit: 20 }), aiRepo: aiRepo(), cfg: cfg(), ...over });

// ---------- deterministic builder ----------

test('builder: day allocation sums to duration, prereqs ordered, nothing invented', () => {
  const plan = buildDeterministicPlan(base, { durationDays: 15, dailyMinutes: 60 });
  assert.equal(plan.days.length, 15);
  assert.equal(plan.priorities.reduce((s, p) => s + p.allocationDays, 0), 15);
  // every topic in the plan came from the report's weak areas
  const known = new Set(base.focusAreas.map((f) => f.tag));
  for (const p of plan.priorities) assert.ok(known.has(p.tag), `invented topic ${p.tag}`);
  // 'dfs and similar' is a prerequisite of 'graphs' -> must come first when both selected
  assert.ok(plan.sequence.indexOf('dfs and similar') < plan.sequence.indexOf('graphs'));
  // measurable milestones + final + reassessment present
  assert.ok(plan.milestones.some((m) => m.measure != null));
  assert.ok(plan.milestones.some((m) => m.id === 'ms:final'));
  assert.ok(plan.reassessment.length >= 1);
});

test('builder: prioritize/deprioritize shift time; exclude removes a topic', () => {
  const plan = buildDeterministicPlan(base, { durationDays: 20, dailyMinutes: 60, prioritizeTags: ['dp'], deprioritizeTags: ['graphs'] });
  const dp = plan.priorities.find((p) => p.tag === 'dp');
  const graphs = plan.priorities.find((p) => p.tag === 'graphs');
  assert.ok(dp.allocationDays > graphs.allocationDays, 'prioritized dp should get more days than deprioritized graphs');

  const excluded = buildDeterministicPlan(base, { durationDays: 20, excludeTags: ['graphs'] });
  assert.ok(!excluded.priorities.find((p) => p.tag === 'graphs'), 'excluded topic must not appear');
});

test('builder: constraints are clamped (out-of-range duration/minutes)', () => {
  const plan = buildDeterministicPlan(base, { durationDays: 9999, dailyMinutes: 1 });
  assert.equal(plan.overview.durationDays, 90); // max
  assert.equal(plan.overview.dailyMinutes, 15); // min
});

test('builder: no weak areas -> safe volume/consistency plan', () => {
  const emptyBase = buildBaseReport({ platform: 'leetcode', level: 'beginner', totals: { total: 10 }, weakItems: [], strongItems: ['array'] });
  const plan = buildDeterministicPlan(emptyBase, { durationDays: 7 });
  assert.equal(plan.priorities.length, 0);
  assert.ok(plan.overview.targetSummary.length > 0);
});

// ---------- enrichment validator ----------

test('plan validator: accepts grounded prose, rejects fabricated number/url/tag', () => {
  const plan = buildDeterministicPlan(base, { durationDays: 30, dailyMinutes: 60 });
  assert.ok(validatePlanProse({ summary: 'A focused 30-day plan.', perTopic: { graphs: 'Drill BFS/DFS.' }, nextSteps: 'Keep going.' }, plan).valid);
  assert.ok(!validatePlanProse({ summary: 'You solved 4242 problems.', perTopic: {}, nextSteps: '' }, plan).valid);
  assert.ok(!validatePlanProse({ summary: 'see http://x.io', perTopic: {}, nextSteps: '' }, plan).valid);
  assert.ok(!validatePlanProse({ summary: 'ok', perTopic: { trees: 'nope' }, nextSteps: '' }, plan).valid);
});

// ---------- service ----------

test('service: AI disabled -> deterministic plan persisted and returned', async () => {
  const s = svc();
  const plan = await s.generate('u1', 'codeforces', { durationDays: 14, dailyMinutes: 45 });
  assert.equal(plan.source, 'deterministic');
  assert.equal(plan.reason, 'ai_disabled');
  assert.equal(plan.overview.durationDays, 14);
  assert.equal(plan.profileHandle, 'tourist');
  assert.ok(plan.progress.totalTasks > 0);
});

test('service: grounded AI enrichment overlays prose, keeps structure', async () => {
  const provider = { async generate() { return { text: JSON.stringify({ summary: 'A sharp 14-day climb.', perTopic: { graphs: 'Hammer BFS/DFS until automatic.', dp: 'Rebuild DP classics.', 'dfs and similar': 'Trace recursion by hand.' }, nextSteps: 'Then ladder up.' }), usage: { promptTokens: 200, completionTokens: 120 } }; } };
  const s = svc({ provider, cfg: cfg({ enabled: true }) });
  const plan = await s.generate('u2', 'codeforces', { durationDays: 14, dailyMinutes: 45 });
  assert.equal(plan.source, 'ai');
  assert.equal(plan.overview.targetSummary, 'A sharp 14-day climb.');
  assert.equal(plan.priorities.find((p) => p.tag === 'graphs').why, 'Hammer BFS/DFS until automatic.');
  assert.equal(plan.days.length, 14); // structure untouched
});

test('service: ungrounded AI enrichment -> deterministic prose kept', async () => {
  const provider = { async generate() { return { text: JSON.stringify({ summary: 'You have solved 9999 problems.', perTopic: {}, nextSteps: '' }), usage: { promptTokens: 50, completionTokens: 30 } }; } };
  const s = svc({ provider, cfg: cfg({ enabled: true }) });
  const plan = await s.generate('u3', 'codeforces', { durationDays: 10 });
  assert.equal(plan.source, 'deterministic');
  assert.ok(plan.reason.startsWith('grounding_failed'));
});

test('service: progress toggle + customize preserves completed tasks', async () => {
  const s = svc();
  let plan = await s.generate('u4', 'codeforces', { durationDays: 14, dailyMinutes: 60 });
  const taskId = plan.days[0].tasks[0].id;
  plan = await s.setProgress('u4', 'codeforces', { taskId, done: true });
  assert.equal(plan.progress.completedTasks, 1);
  assert.ok(plan.days[0].tasks[0].done);

  // customize (change daily minutes) keeps day structure + the completed task id
  plan = await s.customize('u4', 'codeforces', { dailyMinutes: 30 });
  assert.equal(plan.overview.dailyMinutes, 30);
  assert.equal(plan.progress.completedTasks, 1, 'progress should survive a customize');
});

test('service: stale flag set when analytics fingerprint changes', async () => {
  const a = analytics();
  const s = new PlanService({ registry: makeRegistry(a), planRepo: planRepo(), provider: null, rateLimiter: new AiRateLimiter({ dailyLimit: 20 }), aiRepo: aiRepo(), cfg: cfg() });
  await s.generate('u5', 'codeforces', { durationDays: 7 });
  let got = await s.getPlan('u5', 'codeforces');
  assert.equal(got.stale, false);
  a.analyticsFingerprint = 'fp2'; // profile re-synced since the plan was built
  got = await s.getPlan('u5', 'codeforces');
  assert.equal(got.stale, true);
});

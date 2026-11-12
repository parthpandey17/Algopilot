// Chatbot tests — intent routing + the Phase-4 grounding guarantees (fake provider/repo,
// no network/DB/key). Proves factual answers come straight from the report, that the
// backend blocks AI contradictions, and that plan requests delegate to PlanService.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AiRateLimiter } from '../src/ai/rateLimiter.js';
import { classify, INTENT, parsePlanPatch } from '../src/ai/chat/intent.js';
import { ChatService } from '../src/ai/chat/ChatService.js';

const KNOWN = ['graphs', 'dp', 'dfs and similar', 'greedy', 'implementation', 'binary-search', 'tree'];

const evidencePack = {
  platform: 'codeforces', level: 'pupil-specialist', currentRating: 1500,
  weakItems: [
    { tag: 'graphs', weaknessRank: 1, confidence: 37, weaknessScore: 66, detectors: ['CD2', 'CD7'], metrics: { count: 2, accuracy: 0.25 } },
    { tag: 'dp', weaknessRank: 2, confidence: 47, weaknessScore: 53, detectors: ['CD4'], metrics: { count: 2 } },
  ],
  strongItems: ['greedy', 'implementation'], zones: {},
};
const analytics = { analyticsFingerprint: 'fp1', profile: { handle: 'tourist' } };

function makeRegistry(snapshots = []) {
  const adapter = { async readAnalytics() { return analytics; }, buildEvidencePack() { return evidencePack; }, async readSnapshots() { return snapshots; } };
  return { getPlatform: (k) => (k === 'codeforces' ? adapter : null) };
}
function chatRepo() {
  return {
    store: new Map(), key: (u, p) => `${u}:${p}`,
    async get(u, p) { return this.store.get(this.key(u, p)) ?? null; },
    async append(u, p, msgs) { const d = this.store.get(this.key(u, p)) ?? { messages: [] }; d.messages = [...d.messages, ...msgs]; this.store.set(this.key(u, p), d); return d; },
    async clear(u, p) { this.store.set(this.key(u, p), { messages: [] }); },
  };
}
function fakePlan(c = {}) { return { overview: { durationDays: c.durationDays ?? 30, dailyMinutes: c.dailyMinutes ?? 60 }, priorities: [{ tag: 'graphs' }, { tag: 'dp' }], sequence: ['graphs', 'dp'], source: 'deterministic' }; }
function fakePlanService() {
  return { calls: [], async getPlan() { return null; }, async generate(_u, _p, c) { this.calls.push(['generate', c]); return fakePlan(c); }, async customize(_u, _p, patch) { this.calls.push(['customize', patch]); return fakePlan(patch); } };
}
function aiRepo() { return { _t: new Map(), async getMonthlyTokens() { return 0; }, async recordUsage() {} }; }
const cfg = (o = {}) => ({ enabled: false, model: 'gpt-4o-mini', maxTokens: 700, chatMaxTokens: 500, temperature: 0.4, monthlyTokenBudgetPerUser: 200000, dailyRequestLimit: 20, ...o });

function make({ provider = null, snapshots = [], planService = fakePlanService(), cfg: c = cfg() } = {}) {
  return new ChatService({ registry: makeRegistry(snapshots), chatRepo: chatRepo(), planService, provider, rateLimiter: new AiRateLimiter({ dailyLimit: 50 }), aiRepo: aiRepo(), cfg: c });
}

// ---------- intent classification ----------

test('intent: the canonical example questions route correctly', () => {
  const cases = [
    ['What are my weakest topics?', INTENT.WEAK_TOPICS],
    ['Why is Dynamic Programming considered weak for me?', INTENT.WHY_WEAK],
    ['Which topic should I study first?', INTENT.STUDY_FIRST],
    ['Create a 30-day preparation plan.', INTENT.CREATE_PLAN],
    ['I have only one hour daily. Customize my schedule.', INTENT.CUSTOMIZE_PLAN],
    ['I missed 3 days. Adjust my preparation plan.', INTENT.CUSTOMIZE_PLAN],
    ['Recommend my next five practice problems.', INTENT.NEXT_PROBLEMS],
    ['Am I improving compared with my previous analysis?', INTENT.IMPROVEMENT],
    ['Which weak topics have improved?', INTENT.IMPROVEMENT],
    ['Change my current plan to focus more on Dynamic Programming.', INTENT.CUSTOMIZE_PLAN],
    ['How can I improve my Codeforces rating?', INTENT.GENERAL],
    ['Explain a concept and then quiz me.', INTENT.GENERAL],
  ];
  for (const [msg, expected] of cases) {
    assert.equal(classify(msg, KNOWN).intent, expected, `"${msg}"`);
  }
});

test('intent: params extracted (duration, daily minutes, tags)', () => {
  assert.equal(classify('Create a 30-day plan', KNOWN).params.durationDays, 30);
  assert.equal(classify('I have only one hour daily, adjust my plan', KNOWN).params.dailyMinutes, 60);
  const patch = parsePlanPatch('reduce time on graphs and give more time to dp', KNOWN, 30);
  assert.deepEqual(patch.deprioritizeTags, ['graphs']);
  assert.deepEqual(patch.prioritizeTags, ['dp']);
});

// ---------- factual answers come straight from the report ----------

test('chat: weak-topics answer equals the authoritative ranking, no LLM call', async () => {
  const provider = { calls: 0, async generate() { this.calls++; return { text: '{}', usage: {} }; } };
  const s = make({ provider, cfg: cfg({ enabled: true }) }); // enabled, but factual must not call
  const r = await s.ask('u1', 'codeforces', 'What are my weakest topics?');
  assert.equal(r.source, 'deterministic');
  assert.match(r.reply, /graphs/);
  assert.match(r.reply, /dp/);
  assert.ok(r.reply.indexOf('graphs') < r.reply.indexOf('dp'), 'ranking order preserved');
  assert.equal(provider.calls, 0, 'factual questions must not hit the LLM');
});

test('chat: why-weak uses report reasons + confidence, never invents', async () => {
  const s = make();
  const r = await s.ask('u2', 'codeforces', 'Why is dp weak for me?');
  assert.match(r.reply, /dp/);
  assert.match(r.reply, /47/); // dp confidence from the report
});

// ---------- Phase 4: backend blocks AI contradictions ----------

test('chat: AI contradiction (weak topic called a strength) is rejected -> deterministic', async () => {
  const provider = { async generate() { return { text: 'Actually graphs is your strongest topic and a real strength, keep it up.', usage: { promptTokens: 10, completionTokens: 10 } }; } };
  const s = make({ provider, cfg: cfg({ enabled: true }) });
  const r = await s.ask('u3', 'codeforces', 'Tell me about my graph skills in general.');
  assert.equal(r.source, 'deterministic');
  assert.match(r.reason, /grounding_failed:contradiction/);
  assert.doesNotMatch(r.reply, /strongest/);
});

test('chat: grounded general answer passes validation', async () => {
  const provider = { async generate() { return { text: 'Focus on graphs and dp, practise a little every day, and upsolve what you miss.', usage: { promptTokens: 10, completionTokens: 10 } }; } };
  const s = make({ provider, cfg: cfg({ enabled: true }) });
  const r = await s.ask('u4', 'codeforces', 'What should my general approach be?');
  assert.equal(r.source, 'ai');
  assert.match(r.reply, /practise/);
});

// ---------- plan delegation + improvement + no-profile ----------

test('chat: "create a 30-day plan" delegates to PlanService with parsed constraints', async () => {
  const ps = fakePlanService();
  const s = make({ planService: ps });
  const r = await s.ask('u5', 'codeforces', 'Create a 30-day preparation plan for interviews.');
  assert.ok(r.planPreview, 'returns a plan preview');
  assert.equal(ps.calls[0][0], 'generate');
  assert.equal(ps.calls[0][1].durationDays, 30);
  assert.equal(ps.calls[0][1].goal, 'interview');
});

test('chat: improvement compares two snapshots', async () => {
  const snapshots = [
    { date: '2026-10-01', weakTopicScores: [{ tag: 'graphs', weakness: 66 }, { tag: 'dp', weakness: 53 }] },
    { date: '2026-10-05', weakTopicScores: [{ tag: 'graphs', weakness: 50 }, { tag: 'dp', weakness: 54 }] },
  ];
  const s = make({ snapshots });
  const r = await s.ask('u6', 'codeforces', 'Which weak topics have improved?');
  assert.match(r.reply, /graphs/); // graphs weakness fell 66 -> 50
});

test('chat: no analyzed profile -> general help + honest note, factual asks guarded', async () => {
  const registry = { getPlatform: () => ({ async readAnalytics() { return null; }, buildEvidencePack() { return null; }, async readSnapshots() { return []; } }) };
  const s = new ChatService({ registry, chatRepo: chatRepo(), planService: fakePlanService(), provider: null, rateLimiter: new AiRateLimiter({ dailyLimit: 20 }), aiRepo: aiRepo(), cfg: cfg() });
  const r = await s.ask('u7', 'codeforces', 'What are my weakest topics?');
  assert.equal(r.source, 'deterministic');
  assert.match(r.reply, /analyz/i); // tells the user to analyze a profile first
});

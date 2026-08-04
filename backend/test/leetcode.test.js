// LeetCode analytics engine tests — adapter pipeline over a GraphQL fixture, fake
// http client + fake repo (no network/DB).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LeetcodeAdapter } from '../src/platforms/leetcode/adapter.js';

function fixture() {
  const now = Math.floor(Date.now() / 1000); const day = 86400;
  const cal = {}; for (let i = 0; i < 40; i++) cal[now - i * day] = i % 3 === 0 ? 2 : 0;
  return {
    matchedUser: {
      username: 'alice_dev', profile: { ranking: 45211, reputation: 120, countryName: 'India', userAvatar: 'x' },
      submitStatsGlobal: { acSubmissionNum: [
        { difficulty: 'All', count: 512, submissions: 900 },
        { difficulty: 'Easy', count: 230, submissions: 300 },
        { difficulty: 'Medium', count: 240, submissions: 480 },
        { difficulty: 'Hard', count: 42, submissions: 120 },
      ] },
      tagProblemCounts: {
        fundamental: [{ tagName: 'Array', tagSlug: 'array', problemsSolved: 120 }, { tagName: 'String', tagSlug: 'string', problemsSolved: 60 }],
        intermediate: [{ tagName: 'DP', tagSlug: 'dynamic-programming', problemsSolved: 4 }, { tagName: 'Graph', tagSlug: 'graph', problemsSolved: 2 }],
        advanced: [{ tagName: 'Segment Tree', tagSlug: 'segment-tree', problemsSolved: 0 }],
      },
      languageProblemCount: [{ languageName: 'C++', problemsSolved: 300 }],
      userCalendar: { submissionCalendar: JSON.stringify(cal) },
    },
    recentAcSubmissionList: [{ title: 'Two Sum', titleSlug: 'two-sum', timestamp: String(now - day) }],
    userContestRankingHistory: [
      { attended: true, rating: 1550, ranking: 1840, problemsSolved: 3, totalProblems: 4, finishTimeInSeconds: 3600, contest: { title: 'W380', startTime: now - 10 * day } },
      { attended: true, rating: 1602, ranking: 1500, problemsSolved: 4, totalProblems: 4, finishTimeInSeconds: 3200, contest: { title: 'W381', startTime: now - 3 * day } },
    ],
  };
}

function makeAdapter() {
  const raw = fixture();
  const store = {};
  const repo = {
    async saveAnalytics(u, c, a) { store.a = a; }, async getAnalytics() { return store.a ?? null; },
    async saveContests(u, c) { store.c = c; }, async getContests() { return store.c ?? null; },
    async saveSnapshot(u, d, s) { store.s = { date: d, ...s }; }, async getSnapshots() { return store.s ? [store.s] : []; },
    async purge() { },
  };
  return new LeetcodeAdapter({ client: { async postJson() { return { data: raw }; } }, repo });
}

test('normalize maps solved, per-tag counts, calendar, contests', async () => {
  const a = makeAdapter();
  const n = a.normalize(await a.fetchRaw('alice_dev'));
  assert.equal(n.solved.total, 512);
  assert.equal(n.topics.find((t) => t.tag === 'dynamic-programming').solved, 4);
  assert.ok(n.calendar.length > 0);
  assert.equal(n.contests.length, 2);
});

test('confidence renormalizes over available signals (volume drives it here)', async () => {
  const a = makeAdapter();
  const r = a.computeAnalytics(a.normalize(await a.fetchRaw('alice_dev')));
  const conf = Object.fromEntries(r.topics.map((t) => [t.tag, t.confidence]));
  assert.ok(conf.array >= 70, `array strong (${conf.array})`);
  assert.ok(conf['dynamic-programming'] < 50, `dp weak (${conf['dynamic-programming']})`);
});

test('classification: strong/weak/untouched, and untouched excluded from weak', async () => {
  const a = makeAdapter();
  const r = a.computeAnalytics(a.normalize(await a.fetchRaw('alice_dev')));
  assert.ok(r.topicClassification.strong.includes('array'));
  assert.ok(r.topicClassification.weak.includes('dynamic-programming'));
  assert.ok(r.topicClassification.untouched.includes('segment-tree'));
  assert.ok(!r.weakTopics.some((w) => w.tag === 'segment-tree'));
  assert.equal(r.weakTopics[0].weaknessRank, 1);
});

test('totals, acceptance, difficulty, streak, fingerprint, contest trend', async () => {
  const a = makeAdapter();
  const n = a.normalize(await a.fetchRaw('alice_dev'));
  const r = a.computeAnalytics(n);
  assert.equal(r.totals.solved.total, 512);
  assert.ok(Math.abs(r.totals.acceptanceRate - 512 / 900) < 1e-9);
  assert.ok(r.difficultyDistribution.easy > 0.4 && r.difficultyDistribution.easy < 0.5);
  assert.ok(r.totals.maxStreak >= 1);
  assert.ok(r.analyticsFingerprint.startsWith('sha256:'));
  assert.equal(r._contests.trends.ratingDirection, 'improving');
});

test('save persists analytics + contests + a daily snapshot; reads round-trip', async () => {
  const a = makeAdapter();
  const r = a.computeAnalytics(a.normalize(await a.fetchRaw('alice_dev')));
  await a.save({ userId: 'u1', connectionId: 'c1' }, r);
  assert.equal((await a.readAnalytics('u1')).totals.solved.total, 512);
  assert.equal((await a.readContests('u1')).trends.contestsAttended, 2);
  const snaps = await a.readSnapshots('u1');
  assert.equal(snaps.length, 1);
  assert.equal(snaps[0].solved.total, 512);
});

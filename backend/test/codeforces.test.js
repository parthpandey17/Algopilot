// Codeforces analytics engine tests — real per-tag/per-rating computation from a
// submissions fixture, fake REST client + fake repo. Also asserts platform isolation
// (CF tags, never LeetCode slugs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CodeforcesAdapter } from '../src/platforms/codeforces/adapter.js';

function fixture() {
  const now = Math.floor(Date.now() / 1000); const day = 86400;
  const S = [];
  const mk = (cid, idx, rating, tags, verdict, ago) =>
    S.push({ verdict, creationTimeSeconds: now - ago * day, programmingLanguage: 'GNU C++17', problem: { contestId: cid, index: idx, rating, tags } });
  for (let i = 0; i < 12; i++) mk(100 + i, 'A', 800 + (i % 9) * 100, ['greedy', 'implementation'], 'OK', i);
  for (let i = 0; i < 6; i++) mk(200 + i, 'B', 1000 + (i % 5) * 100, ['math'], 'OK', 30 + i);
  for (let i = 0; i < 8; i++) mk(300 + i, 'C', 1600, ['graphs', 'dfs and similar'], i < 2 ? 'OK' : 'WRONG_ANSWER', 60 + i);
  mk(400, 'D', 1500, ['dp'], 'OK', 200); mk(401, 'E', 1400, ['dp'], 'OK', 210);
  return {
    user: { handle: 'karan', rating: 1500, maxRating: 1610, rank: 'specialist', maxRank: 'expert', contribution: 12, friendOfCount: 30, titlePhoto: 'x' },
    submissions: S,
    contests: [
      { contestId: 1, contestName: 'R900', ratingUpdateTimeSeconds: now - 20 * day, oldRating: 1450, newRating: 1490, rank: 1200 },
      { contestId: 2, contestName: 'R901', ratingUpdateTimeSeconds: now - 5 * day, oldRating: 1490, newRating: 1500, rank: 1100 },
    ],
  };
}

function makeAdapter() {
  const raw = fixture();
  const store = {};
  const client = { async json(url) { return { status: 'OK', result: url.includes('user.info') ? [raw.user] : url.includes('user.rating') ? raw.contests : raw.submissions }; } };
  const repo = {
    async saveAnalytics(u, c, a) { store.a = a; }, async getAnalytics() { return store.a ?? null; },
    async saveContests(u, c) { store.c = c; }, async getContests() { return store.c ?? null; },
    async saveSnapshot(u, d, s) { store.s = { date: d, ...s }; }, async getSnapshots() { return store.s ? [store.s] : []; },
    async purge() { },
  };
  return new CodeforcesAdapter({ client, repo });
}

test('normalize computes real per-tag accuracy from verdicts', async () => {
  const a = makeAdapter();
  const n = a.normalize(await a.fetchRaw('karan'));
  assert.equal(n.profile.currentRating, 1500);
  assert.ok(n.problemsSolved > 0);
  const greedy = n.tags.find((t) => t.tag === 'greedy');
  const graphs = n.tags.find((t) => t.tag === 'graphs');
  assert.ok(greedy.count >= 8 && greedy.accuracy === 1);
  assert.ok(graphs.accuracy < 0.5);
});

test('tag confidence, weak detection, and ranking', async () => {
  const a = makeAdapter();
  const r = a.computeAnalytics(a.normalize(await a.fetchRaw('karan')));
  const conf = Object.fromEntries(r.tags.map((t) => [t.tag, t.confidence]));
  assert.ok(conf.greedy > conf.graphs);
  assert.ok(r.weakTags.some((w) => w.tag === 'graphs'));
  assert.equal(r.weakTags[0].weaknessRank, 1);
  assert.ok(r.weakTags[0].detectors.length > 0);
});

test('rating histogram (28 bands) + comfort/stretch/impossible zones', async () => {
  const a = makeAdapter();
  const r = a.computeAnalytics(a.normalize(await a.fetchRaw('karan')));
  assert.equal(r.ratingHistogram.length, 28);
  assert.ok(r.ratingHistogram.find((b) => b.rating === 1600).attempted > 0);
  assert.ok('comfort' in r.zones && 'stretch' in r.zones && 'impossible' in r.zones);
  assert.ok(r.ratingStats.highestSolvedRating >= 1600);
});

test('contest analysis + fingerprint + platform isolation (CF tags only)', async () => {
  const a = makeAdapter();
  const r = a.computeAnalytics(a.normalize(await a.fetchRaw('karan')));
  assert.ok(r.analyticsFingerprint.startsWith('sha256:'));
  assert.equal(r._contests.trends.contestsAttended, 2);
  assert.equal(r._contests.trends.performanceDirection, 'improving');
  assert.ok(r.tags.some((t) => t.tag === 'greedy'));
  assert.ok(!r.tags.some((t) => t.tag === 'dynamic-programming')); // never a LeetCode slug
});

test('save + read round-trip (analytics + snapshot)', async () => {
  const a = makeAdapter();
  const r = a.computeAnalytics(a.normalize(await a.fetchRaw('karan')));
  await a.save({ userId: 'u9', connectionId: 'c9' }, r);
  assert.equal((await a.readAnalytics('u9')).profile.currentRating, 1500);
  assert.equal((await a.readSnapshots('u9')).length, 1);
});

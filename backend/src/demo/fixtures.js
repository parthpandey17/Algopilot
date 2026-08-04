// Demo fixtures for Guest Mode (Phase 2 §guest, Stage 8.8).
// WHY compute through the REAL engines: demo analytics then have the identical shape to
// live analytics, so the same controllers + DataSource abstraction serve both with zero
// divergence. We build canonical NormalizedProfiles here and run them through each
// adapter's computeAnalytics. History is a small synthetic series in snapshot shape.
//
// Everything is lazily computed once and memoized.

import { leetcodeAdapter } from '../platforms/leetcode/adapter.js';
import { codeforcesAdapter } from '../platforms/codeforces/adapter.js';

const DAY = 86_400_000;
const now = Date.now();
const iso = (ms) => new Date(ms).toISOString();
const dayStr = (ms) => iso(ms).slice(0, 10);

// ---- LeetCode demo (normalized profile) ----
function leetcodeNormalized() {
  const calendar = [];
  for (let i = 0; i < 120; i++) calendar.push({ date: dayStr(now - i * DAY), count: i % 4 === 0 ? 3 : i % 7 === 0 ? 1 : 0 });
  return {
    platform: 'leetcode',
    profile: { username: 'demo_coder', avatar: null, ranking: 128456, reputation: 42, country: 'Demoland' },
    solved: { easy: 180, medium: 210, hard: 35, total: 425 },
    submissionStats: { totalAccepted: 425, totalSubmissions: 690 },
    calendar,
    languages: [{ lang: 'Python', count: 250 }, { lang: 'C++', count: 175 }],
    recent: [{ title: 'Coin Change', titleSlug: 'coin-change', timestamp: now - 2 * DAY, status: 'Accepted' }],
    topics: [
      { tag: 'array', solved: 140, emh: { easy: 90, medium: 45, hard: 5 }, attempted: null, acceptance: null, averageAttempts: null, totalSubs: null, lastSolvedTs: null, weeklyActivity: [] },
      { tag: 'hash-table', solved: 70, emh: { easy: 40, medium: 28, hard: 2 }, attempted: null, acceptance: null, averageAttempts: null, totalSubs: null, lastSolvedTs: null, weeklyActivity: [] },
      { tag: 'dynamic-programming', solved: 12, emh: { easy: 4, medium: 6, hard: 2 }, attempted: null, acceptance: null, averageAttempts: null, totalSubs: null, lastSolvedTs: null, weeklyActivity: [] },
      { tag: 'graph', solved: 6, emh: { easy: 2, medium: 3, hard: 1 }, attempted: null, acceptance: null, averageAttempts: null, totalSubs: null, lastSolvedTs: null, weeklyActivity: [] },
      { tag: 'greedy', solved: 4, emh: { easy: 4, medium: 0, hard: 0 }, attempted: null, acceptance: null, averageAttempts: null, totalSubs: null, lastSolvedTs: null, weeklyActivity: [] },
      { tag: 'segment-tree', solved: 0, emh: { easy: 0, medium: 0, hard: 0 }, attempted: null, acceptance: null, averageAttempts: null, totalSubs: null, lastSolvedTs: null, weeklyActivity: [] },
    ],
    contests: [
      { title: 'Weekly 380', date: iso(now - 21 * DAY), rating: 1520, ranking: 4200, problemsSolved: 3, totalProblems: 4, finishTimeSeconds: 4100 },
      { title: 'Weekly 381', date: iso(now - 14 * DAY), rating: 1548, ranking: 3800, problemsSolved: 3, totalProblems: 4, finishTimeSeconds: 3900 },
      { title: 'Weekly 382', date: iso(now - 7 * DAY), rating: 1601, ranking: 2600, problemsSolved: 4, totalProblems: 4, finishTimeSeconds: 3400 },
    ],
  };
}

// ---- Codeforces demo (normalized profile) ----
function codeforcesNormalized() {
  const byRating = {};
  const add = (r, s, a) => { byRating[r] = { solved: s, attempted: a }; };
  add(800, 30, 31); add(900, 28, 30); add(1000, 25, 28); add(1100, 22, 26); add(1200, 18, 24);
  add(1300, 14, 22); add(1400, 10, 20); add(1500, 6, 18); add(1600, 3, 16); add(1700, 1, 12);
  const calendar = [];
  for (let i = 0; i < 120; i++) calendar.push({ date: dayStr(now - i * DAY), count: i % 3 === 0 ? 2 : 0 });
  return {
    platform: 'codeforces',
    profile: { handle: 'demo_cf', currentRating: 1450, maxRating: 1520, rank: 'specialist', maxRank: 'specialist', contribution: 5, friendsOfCount: 40, avatar: null },
    problemsSolved: 157,
    submissionStats: { accepted: 157, total: 320 },
    byRating,
    tags: [
      { tag: 'implementation', count: 60, attempts: 80, accuracy: 0.75, avgRating: 1150, maxSolvedRating: 1600, recencyDays: 3, weeklyActivity: [] },
      { tag: 'greedy', count: 40, attempts: 60, accuracy: 0.66, avgRating: 1250, maxSolvedRating: 1600, recencyDays: 5, weeklyActivity: [] },
      { tag: 'math', count: 30, attempts: 55, accuracy: 0.54, avgRating: 1300, maxSolvedRating: 1500, recencyDays: 10, weeklyActivity: [] },
      { tag: 'dp', count: 12, attempts: 40, accuracy: 0.30, avgRating: 1400, maxSolvedRating: 1400, recencyDays: 25, weeklyActivity: [] },
      { tag: 'graphs', count: 8, attempts: 45, accuracy: 0.18, avgRating: 1500, maxSolvedRating: 1500, recencyDays: 40, weeklyActivity: [] },
    ],
    languages: [{ lang: 'GNU C++17', count: 300 }],
    calendar,
    contests: [
      { contestId: 1900, name: 'Round 900', date: iso(now - 28 * DAY), oldRating: 1380, newRating: 1410, rank: 3200 },
      { contestId: 1901, name: 'Round 901', date: iso(now - 14 * DAY), oldRating: 1410, newRating: 1442, rank: 2900 },
      { contestId: 1902, name: 'Round 902', date: iso(now - 3 * DAY), oldRating: 1442, newRating: 1450, rank: 2700 },
    ],
  };
}

function historySeries(kind) {
  // 8 weekly points showing steady growth, in buildSnapshot() shape.
  const out = [];
  for (let w = 7; w >= 0; w--) {
    const date = dayStr(now - w * 7 * DAY);
    if (kind === 'leetcode') {
      const total = 300 + (7 - w) * 18;
      out.push({ date, solved: { total, easy: Math.round(total * 0.42), medium: Math.round(total * 0.5), hard: Math.round(total * 0.08) }, acceptanceRate: 0.6 + (7 - w) * 0.005, topicStats: [], weakTopicScores: [] });
    } else {
      out.push({ date, currentRating: 1380 + (7 - w) * 10, maxRating: 1520, problemsSolved: 120 + (7 - w) * 5, acceptanceRate: 0.48 + (7 - w) * 0.003, tagStats: [], weakTopicScores: [] });
    }
  }
  return out;
}

let _cache = null;
export function demoData() {
  if (_cache) return _cache;
  const lcAnalytics = leetcodeAdapter.computeAnalytics(leetcodeNormalized());
  const lcContests = lcAnalytics._contests; delete lcAnalytics._contests;
  const cfAnalytics = codeforcesAdapter.computeAnalytics(codeforcesNormalized());
  const cfContests = cfAnalytics._contests; delete cfAnalytics._contests;
  _cache = {
    leetcode: { analytics: lcAnalytics, contests: lcContests, history: historySeries('leetcode') },
    codeforces: { analytics: cfAnalytics, contests: cfContests, history: historySeries('codeforces') },
  };
  return _cache;
}

export default demoData;

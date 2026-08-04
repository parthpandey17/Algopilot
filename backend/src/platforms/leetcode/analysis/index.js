// LeetCode analytics orchestrator (Phase 5). Pure: NormalizedProfile -> AnalyticsResult.
// Also builds the AI evidence pack and the daily snapshot, and derives the stable
// analytics fingerprint (Phase 3/5) that gates AI regeneration.
import { createHash } from 'node:crypto';
import { safeDiv } from '../../../shared/utils/stats.js';
import { analyzeTopics } from './weakness.js';
import { computeStreaks } from './streaks.js';
import { computeTrends } from './trends.js';

export function computeLeetcodeAnalytics(normalized, cfg) {
  const solved = normalized.solved ?? { easy: 0, medium: 0, hard: 0, total: 0 };
  const total = solved.total ?? solved.easy + solved.medium + solved.hard;

  const acceptanceRate = safeDiv(
    normalized.submissionStats?.totalAccepted ?? 0,
    normalized.submissionStats?.totalSubmissions ?? 0,
  );

  const difficultyDistribution = total > 0
    ? { easy: solved.easy / total, medium: solved.medium / total, hard: solved.hard / total }
    : { easy: 0, medium: 0, hard: 0 };

  const { currentStreak, maxStreak } = computeStreaks(normalized.calendar ?? []);
  const trends = computeTrends(normalized.calendar ?? []);
  const { topics, weakTopics, classification } = analyzeTopics(normalized.topics ?? [], cfg);

  const result = {
    platform: 'leetcode',
    profile: normalized.profile,
    totals: { solved: { ...solved, total }, acceptanceRate, currentStreak, maxStreak },
    difficultyDistribution,
    calendar: normalized.calendar ?? [],
    languages: normalized.languages ?? [],
    trends,
    topics,
    weakTopics,
    topicClassification: classification,
    recentActivity: normalized.recent ?? [],
    computedAt: new Date().toISOString(),
  };

  result.analyticsFingerprint = fingerprint(result);
  return result;
}

// Fingerprint: hash only decision-relevant fields, with volatile values bucketed, so
// AI regenerates on MEANINGFUL change only (Phase 3 §8).
export function fingerprint(a) {
  const semantic = {
    solved: a.totals.solved,
    acceptance: round(a.totals.acceptanceRate, 2),
    topics: (a.topics ?? [])
      .map((t) => ({
        tag: t.tag,
        solved: t.problemsSolved,
        acc: round(t.acceptance, 2),
        rank: t.weaknessRank,
      }))
      .sort((x, y) => (x.tag < y.tag ? -1 : 1)),
  };
  return 'sha256:' + createHash('sha256').update(JSON.stringify(semantic)).digest('hex').slice(0, 32);
}

function round(v, dp) {
  if (v == null) return null;
  const f = 10 ** dp;
  return Math.round(v * f) / f;
}

// AI evidence pack: top-K weak topics + their evidence (Phase 5 §10). Platform-shaped.
export function buildEvidencePack(analytics, k = 5) {
  return {
    platform: 'leetcode',
    level: levelOf(analytics),
    totals: analytics.totals.solved,
    weakItems: (analytics.weakTopics ?? []).slice(0, k),
    strongItems: (analytics.topicClassification?.strong ?? []).slice(0, 3),
  };
}

function levelOf(a) {
  const total = a.totals.solved.total ?? 0;
  if (total < 100) return 'beginner';
  if (total < 400) return 'intermediate';
  return 'advanced';
}

// Lightweight daily snapshot (Phase 3 §6) for trends-over-time.
export function buildSnapshot(analytics) {
  return {
    solved: analytics.totals.solved,
    acceptanceRate: analytics.totals.acceptanceRate,
    topicStats: (analytics.topics ?? []).map((t) => ({
      tag: t.tag,
      solved: t.problemsSolved,
      confidence: t.confidence,
      weaknessRank: t.weaknessRank,
    })),
    weakTopicScores: (analytics.weakTopics ?? []).map((w) => ({ tag: w.tag, weakness: w.weaknessScore })),
  };
}

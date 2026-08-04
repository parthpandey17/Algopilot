// Codeforces analytics orchestrator (Phase 5). Pure: NormalizedProfile -> AnalyticsResult.
import { createHash } from 'node:crypto';
import { safeDiv, slopeTrend, slope } from '../../../shared/utils/stats.js';
import { ratingAnalysis, analyzeTags } from './metrics.js';

export function computeCodeforcesAnalytics(normalized, cfg) {
  const R = normalized.profile.currentRating ?? 0;

  const rating = ratingAnalysis(normalized.byRating ?? {}, R, cfg);
  const { tags, weakTags, classification } = analyzeTags(normalized.tags ?? [], R, cfg);

  const acceptanceRate = safeDiv(normalized.submissionStats?.accepted ?? 0, normalized.submissionStats?.total ?? 0);

  const result = {
    platform: 'codeforces',
    profile: normalized.profile,
    problemsSolved: normalized.problemsSolved ?? 0,
    acceptanceRate,
    calendar: normalized.calendar ?? [],
    languages: normalized.languages ?? [],
    ratingHistogram: rating.histogram,
    ratingStats: rating.stats,
    zones: rating.zones,
    tags,
    weakTags,
    tagClassification: classification,
    computedAt: new Date().toISOString(),
  };
  result.analyticsFingerprint = fingerprint(result);
  return result;
}

export function fingerprint(a) {
  const semantic = {
    solved: a.problemsSolved,
    rating: a.profile.currentRating,
    maxRating: a.profile.maxRating,
    tags: (a.tags ?? [])
      .map((t) => ({ tag: t.tag, count: t.count, acc: round(t.accuracy, 2), rank: t.weaknessRank }))
      .sort((x, y) => (x.tag < y.tag ? -1 : 1)),
  };
  return 'sha256:' + createHash('sha256').update(JSON.stringify(semantic)).digest('hex').slice(0, 32);
}
function round(v, dp) { if (v == null) return null; const f = 10 ** dp; return Math.round(v * f) / f; }

export function buildEvidencePack(analytics, k = 5) {
  return {
    platform: 'codeforces',
    level: levelOf(analytics.profile.currentRating ?? 0),
    currentRating: analytics.profile.currentRating,
    weakItems: (analytics.weakTags ?? []).slice(0, k),
    strongItems: (analytics.tagClassification?.strong ?? []).slice(0, 3),
    zones: analytics.zones,
  };
}
function levelOf(r) {
  if (r < 1200) return 'newbie';
  if (r < 1600) return 'pupil-specialist';
  if (r < 1900) return 'expert';
  return 'candidate-master+';
}

export function buildSnapshot(analytics) {
  return {
    currentRating: analytics.profile.currentRating,
    maxRating: analytics.profile.maxRating,
    problemsSolved: analytics.problemsSolved,
    acceptanceRate: analytics.acceptanceRate,
    tagStats: (analytics.tags ?? []).map((t) => ({ tag: t.tag, solved: t.count, confidence: t.confidence, weaknessRank: t.weaknessRank })),
    weakTopicScores: (analytics.weakTags ?? []).map((w) => ({ tag: w.tag, weakness: w.weaknessScore })),
  };
}

// Contest analysis (Phase 5 §9.2, Codeforces).
export function computeContestAnalysis(contests) {
  if (!contests.length) return { contests: [], trends: null };
  const changes = contests.map((c) => c.newRating - c.oldRating);
  const ratingSeries = contests.map((c) => c.newRating);
  const sd = stddev(changes);
  return {
    contests: contests.map((c) => ({
      contestId: c.contestId,
      name: c.name,
      date: c.date,
      oldRating: c.oldRating,
      newRating: c.newRating,
      ratingChange: c.newRating - c.oldRating,
      rank: c.rank,
    })),
    trends: {
      contestsAttended: contests.length,
      ratingSeries,
      performanceDirection: slopeTrend(ratingSeries, 5),
      performanceSlope: Number(slope(ratingSeries).toFixed(2)),
      consistency: Math.round(100 * Math.max(0, 1 - sd / 150)),
    },
  };
}
function stddev(xs) {
  if (xs.length < 2) return 0;
  const m = xs.reduce((s, v) => s + v, 0) / xs.length;
  return Math.sqrt(xs.reduce((s, v) => s + (v - m) ** 2, 0) / xs.length);
}

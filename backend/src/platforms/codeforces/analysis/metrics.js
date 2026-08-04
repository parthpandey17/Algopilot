// Codeforces analytics (Phase 5 §4, §5, §8). Pure. CF tags + NUMERIC ratings ONLY —
// never LeetCode tags/difficulty. Fully separate from the LeetCode engine (isolation).
import { createHash } from 'node:crypto';
import { saturate, clamp, recencyFactor, safeDiv, trendDirection, slope, mean } from '../../../shared/utils/stats.js';

// Reuse the consistency formula shape (regularity * 1/(1+cv)) via stats where possible.
function consistency(weekly = []) {
  // local, same formula as Phase 5 §4
  const N = weekly.length || 1;
  const active = weekly.filter((w) => w > 0).length;
  const regularity = active / N;
  const m = mean(weekly) || 0;
  const sd = m ? Math.sqrt(weekly.reduce((s, v) => s + (v - m) ** 2, 0) / weekly.length) : 0;
  const cvv = m ? sd / m : 0;
  return clamp(100 * regularity * (1 / (1 + cvv)), 0, 100);
}

// Confidence for a CF tag: volume + accuracy + difficulty-REACH + recency + consistency.
export function tagConfidence(tag, currentRating, cfg) {
  const w = cfg.weights;
  const volume = saturate(tag.count ?? 0, cfg.saturationK);
  const accuracy = tag.accuracy ?? null;
  const reach = tag.maxSolvedRating == null
    ? null
    : clamp((tag.maxSolvedRating - (currentRating - 300)) / cfg.reachSpan, 0, 1);
  const recency = tag.recencyDays == null ? null : recencyFactor(tag.recencyDays, cfg.recencyHalfLifeDays);
  const cons = (tag.weeklyActivity ?? []).length ? consistency(tag.weeklyActivity) / 100 : null;

  const parts = [
    { w: w.volume, v: volume },
    { w: w.accuracy, v: accuracy },
    { w: w.reach, v: reach },
    { w: w.recency, v: recency },
    { w: w.consistency, v: cons },
  ].filter((p) => p.v != null);
  const totalW = parts.reduce((s, p) => s + p.w, 0) || 1;
  const confidence = 100 * parts.reduce((s, p) => s + (p.w / totalW) * p.v, 0);
  return { confidence: clamp(confidence, 0, 100), reach, recency, partial: parts.length < 5 };
}

// Rating histogram + zones relative to current rating (Phase 5 §8).
export function ratingAnalysis(byRating, currentRating, cfg) {
  const t = cfg.thresholds;
  const bands = [];
  for (let r = 800; r <= 3500; r += 100) {
    const b = byRating[r] ?? { solved: 0, attempted: 0 };
    bands.push({ rating: r, solved: b.solved, attempted: b.attempted, solveRate: safeDiv(b.solved, b.attempted) });
  }
  const solvedRatings = [];
  for (const b of bands) for (let i = 0; i < b.solved; i++) solvedRatings.push(b.rating);

  const comfort = bands.filter((b) => b.attempted >= t.minAttemptsForZone && (b.solveRate ?? 0) >= t.comfortSolveRate);
  const stretch = bands.filter((b) => b.rating >= currentRating && b.rating <= currentRating + 200 &&
    b.attempted >= t.minAttemptsForZone && (b.solveRate ?? 0) >= t.stretchSolveRateLo && (b.solveRate ?? 0) < t.comfortSolveRate);
  const impossible = bands.filter((b) => b.rating >= currentRating + 300 && b.attempted >= t.minAttemptsForZone && (b.solveRate ?? 1) < t.impossibleSolveRate);

  const band = (arr) => (arr.length ? { min: arr[0].rating, max: arr[arr.length - 1].rating } : null);

  return {
    histogram: bands,
    stats: {
      averageSolvedRating: solvedRatings.length ? Math.round(mean(solvedRatings)) : null,
      highestSolvedRating: solvedRatings.length ? Math.max(...solvedRatings) : null,
    },
    zones: { comfort: band(comfort), stretch: band(stretch), impossible: band(impossible) },
  };
}

// Weak-tag detection + hybrid modifier (mirrors LeetCode but with CF signals).
const SIGNIFICANT = new Set(['CD3', 'CD7', 'CD5star']);
export function analyzeTags(tags, currentRating, cfg) {
  const t = cfg.thresholds;
  const cards = tags.map((tag) => {
    const c = tagConfidence(tag, currentRating, cfg);
    const detectors = [];
    if (tag.accuracy != null && tag.accuracy < t.poorAccuracy && (tag.attempts ?? 0) >= 4) detectors.push('CD2');
    if (tag.recencyDays != null && tag.recencyDays > t.staleDays) detectors.push('CD4');
    // abandoned (significant): stale + low volume relative to attempts
    if (tag.recencyDays != null && tag.recencyDays > t.staleDays && (tag.count ?? 0) < 5) detectors.push('CD3');
    // low consistency
    if ((tag.weeklyActivity ?? []).length && consistency(tag.weeklyActivity) < t.lowConsistency) detectors.push('CD6');
    // difficulty stalled (significant): maxSolvedRating well below current
    if (tag.maxSolvedRating != null && tag.maxSolvedRating <= currentRating - 200 && (tag.count ?? 0) >= 3) detectors.push('CD7');
    // fails despite practice (significant)
    if (tag.accuracy != null && tag.accuracy < t.poorAccuracy && (tag.count ?? 0) >= 10) detectors.push('CD5star');

    const significant = detectors.filter((d) => SIGNIFICANT.has(d)).length;
    const modifier = Math.min(significant * cfg.detectorModifier.delta, cfg.detectorModifier.cap);
    const confidence = Math.round(c.confidence);
    const weaknessScore = clamp(100 - confidence + modifier, 0, 100);
    return {
      tag: tag.tag,
      count: tag.count ?? 0,
      accuracy: tag.accuracy ?? null,
      attempts: tag.attempts ?? 0,
      avgRating: tag.avgRating ?? null,
      maxSolvedRating: tag.maxSolvedRating ?? null,
      recencyDays: tag.recencyDays ?? null,
      confidence,
      detectors,
      weaknessScore,
    };
  });

  const candidates = cards
    .filter((c) => c.count > 0 && (c.confidence < t.weakConfidence || c.detectors.length >= 2))
    .sort((a, b) => b.weaknessScore - a.weaknessScore || b.detectors.length - a.detectors.length || (a.accuracy ?? 1) - (b.accuracy ?? 1) || a.count - b.count);

  const weakTags = candidates.map((c, i) => ({
    tag: c.tag,
    weaknessRank: i + 1,
    confidence: c.confidence,
    weaknessScore: Math.round(c.weaknessScore),
    detectors: c.detectors,
    metrics: { count: c.count, accuracy: c.accuracy, avgRating: c.avgRating, maxSolvedRating: c.maxSolvedRating, recencyDays: c.recencyDays },
  }));

  const rankByTag = new Map(weakTags.map((w) => [w.tag, w.weaknessRank]));
  const fullTags = cards.map((c) => ({ ...c, weaknessRank: rankByTag.get(c.tag) ?? null, detectors: undefined, weaknessScore: undefined }));

  const classification = {
    strong: cards.filter((c) => c.confidence >= t.strongConfidence).map((c) => c.tag),
    weak: weakTags.map((w) => w.tag),
  };
  return { tags: fullTags, weakTags, classification };
}

export { trendDirection, slope, consistency };

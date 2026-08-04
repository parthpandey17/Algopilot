// LeetCode confidence + consistency (Phase 5 §3, §4). Pure functions.
import { saturate, clamp, recencyFactor, cv, mean, stddev, daysBetween } from '../../../shared/utils/stats.js';

// Consistency ∈ [0,100] from weekly activity counts: steady practice scores high,
// a single old burst scores low.
export function consistencyScore(weeklyActivity = []) {
  const N = weeklyActivity.length || 1;
  const activeWeeks = weeklyActivity.filter((w) => w > 0).length;
  const regularity = activeWeeks / N;
  const burstiness = cv(weeklyActivity);
  return clamp(100 * regularity * (1 / (1 + burstiness)), 0, 100);
}

// Per-topic confidence ∈ [0,100] (higher = stronger). Returns the components too,
// so the AI/deterministic layers and the UI can cite exactly what drove the score.
//
// Key design point: when a component is UNAVAILABLE (e.g. LeetCode's public API omits
// per-tag accuracy/recency), we DROP it and RENORMALIZE the remaining weights rather
// than padding with a neutral 0.5. Padding would drag every score toward the middle
// and make "strong"/"weak" meaningless; renormalizing lets the score reflect the
// signal we actually have (e.g. volume alone).
export function topicConfidence(topic, cfg) {
  const w = cfg.weights;
  const recencyDays = topic.lastSolvedTs != null ? daysBetween(topic.lastSolvedTs) : null;

  const volume = saturate(topic.solved ?? 0, cfg.saturationK);
  const efficiency = topic.averageAttempts == null
    ? null
    : clamp(1 - (topic.averageAttempts - 1) / (cfg.maxAttemptsForEfficiency - 1), 0, 1);
  const recency = recencyDays == null ? null : recencyFactor(recencyDays, cfg.recencyHalfLifeDays);
  const hasConsistency = (topic.weeklyActivity ?? []).length > 0;
  const cons = hasConsistency ? consistencyScore(topic.weeklyActivity) / 100 : null;

  const parts = [
    { w: w.volume, v: volume },
    { w: w.accuracy, v: topic.acceptance ?? null },
    { w: w.efficiency, v: efficiency },
    { w: w.recency, v: recency },
    { w: w.consistency, v: cons },
  ].filter((p) => p.v != null);

  const totalW = parts.reduce((s, p) => s + p.w, 0) || 1;
  const confidence = 100 * parts.reduce((s, p) => s + (p.w / totalW) * p.v, 0);
  const partial = parts.length < 5;

  return {
    confidence: clamp(confidence, 0, 100),
    components: {
      volume,
      accuracy: topic.acceptance ?? null,
      efficiency,
      recency,
      consistency: cons,
    },
    recencyDays,
    partial,
  };
}

// Simple percentile helper for detector thresholds.
export function percentile(values, p) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const idx = clamp(Math.floor((p / 100) * s.length), 0, s.length - 1);
  return s[idx];
}

export { mean, stddev };

// Scoring configuration (Phase 5: "no hard-coded scoring constants").
// WHY: every weight, saturation constant, half-life, and threshold used by the
// analytics engine lives here, overridable by env, so the model can be recalibrated
// without touching algorithm code. Weights are validated to sum to ~1.

function num(envName, fallback) {
  const v = process.env[envName];
  return v === undefined ? fallback : Number(v);
}

export const scoringConfig = {
  leetcode: {
    saturationK: num('LC_SATURATION_K', 8),
    recencyHalfLifeDays: num('LC_RECENCY_HALFLIFE', 60),
    consistencyWeeks: num('LC_CONSISTENCY_WEEKS', 12),
    weights: {
      volume: num('LC_W_VOLUME', 0.3),
      accuracy: num('LC_W_ACCURACY', 0.3),
      efficiency: num('LC_W_EFFICIENCY', 0.15),
      recency: num('LC_W_RECENCY', 0.15),
      consistency: num('LC_W_CONSISTENCY', 0.1),
    },
    maxAttemptsForEfficiency: num('LC_MAX_ATTEMPTS', 5),
    thresholds: {
      weakConfidence: num('LC_WEAK_CONFIDENCE', 50),
      strongConfidence: num('LC_STRONG_CONFIDENCE', 70),
      poorAccuracy: num('LC_POOR_ACCURACY', 0.45),
      lowConsistency: num('LC_LOW_CONSISTENCY', 30),
      staleDays: num('LC_STALE_DAYS', 90),
      abandonedIdleDays: num('LC_ABANDONED_IDLE_DAYS', 60),
      repeatedFailAttempts: num('LC_REPEATED_FAIL_ATTEMPTS', 3),
      minAttemptsForAccuracySignal: num('LC_MIN_ATTEMPTS_ACC', 4),
      substantialPractice: num('LC_SUBSTANTIAL_PRACTICE', 8),
    },
    detectorModifier: { delta: num('DETECTOR_DELTA', 3), cap: num('DETECTOR_CAP', 12) },
  },
  codeforces: {
    saturationK: num('CF_SATURATION_K', 15),
    recencyHalfLifeDays: num('CF_RECENCY_HALFLIFE', 60),
    consistencyWeeks: num('CF_CONSISTENCY_WEEKS', 12),
    weights: {
      volume: num('CF_W_VOLUME', 0.25),
      accuracy: num('CF_W_ACCURACY', 0.25),
      reach: num('CF_W_REACH', 0.25),
      recency: num('CF_W_RECENCY', 0.15),
      consistency: num('CF_W_CONSISTENCY', 0.1),
    },
    reachSpan: num('CF_REACH_SPAN', 600), // rating span used to normalize difficulty reach
    thresholds: {
      weakConfidence: num('CF_WEAK_CONFIDENCE', 50),
      strongConfidence: num('CF_STRONG_CONFIDENCE', 70),
      poorAccuracy: num('CF_POOR_ACCURACY', 0.45),
      lowConsistency: num('CF_LOW_CONSISTENCY', 30),
      staleDays: num('CF_STALE_DAYS', 90),
      minAttemptsForZone: num('CF_MIN_ATTEMPTS_ZONE', 3),
      comfortSolveRate: num('CF_COMFORT_RATE', 0.7),
      stretchSolveRateLo: num('CF_STRETCH_RATE_LO', 0.2),
      impossibleSolveRate: num('CF_IMPOSSIBLE_RATE', 0.1),
    },
    detectorModifier: { delta: num('DETECTOR_DELTA', 3), cap: num('DETECTOR_CAP', 12) },
  },
};

export default scoringConfig;

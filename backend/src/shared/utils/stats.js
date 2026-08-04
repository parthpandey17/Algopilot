// Shared statistical primitives (Phase 5 §2).
// WHY: these are the ONLY math shared between LeetCode and Codeforces analytics.
// Everything is pure, deterministic, and guards against divide-by-zero so no NaN/
// Infinity ever reaches storage. Platform-specific logic lives in each module.

export function safeDiv(a, b) {
  return b === 0 || b == null ? null : a / b;
}

export function clamp(x, lo, hi) {
  return Math.max(lo, Math.min(hi, x));
}

export function mean(xs) {
  if (!xs || xs.length === 0) return null;
  return xs.reduce((s, v) => s + v, 0) / xs.length;
}

export function median(xs) {
  if (!xs || xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function stddev(xs) {
  if (!xs || xs.length < 2) return 0;
  const m = mean(xs);
  const variance = xs.reduce((s, v) => s + (v - m) ** 2, 0) / xs.length;
  return Math.sqrt(variance);
}

// Diminishing-returns volume score, ∈ [0,1). Fair across skill levels (Phase 5 §1).
export function saturate(v, k) {
  if (v <= 0) return 0;
  return v / (v + k);
}

export function minMax(x, lo, hi) {
  if (hi === lo) return 0.5;
  return clamp((x - lo) / (hi - lo), 0, 1);
}

// Exponential recency decay with a configurable half-life H (days).
// recencyFactor(H days) = 0.5 ; (2H) = 0.25 ...
export function recencyFactor(days, halfLifeDays) {
  if (days == null) return 0.5; // neutral when unknown
  return 2 ** (-Math.max(0, days) / halfLifeDays);
}

// Coefficient of variation (spikiness). 0 = perfectly steady.
export function cv(xs) {
  const m = mean(xs);
  if (!m) return 0;
  return stddev(xs) / m;
}

// Least-squares slope over the series index (trend direction).
export function slope(ys) {
  if (!ys || ys.length < 2) return 0;
  const n = ys.length;
  const xbar = (n - 1) / 2;
  const ybar = mean(ys);
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - xbar) * (ys[i] - ybar);
    den += (i - xbar) ** 2;
  }
  return den === 0 ? 0 : num / den;
}

// Exponentially weighted moving average.
export function ewma(ys, alpha = 0.3) {
  if (!ys || ys.length === 0) return [];
  const out = [ys[0]];
  for (let i = 1; i < ys.length; i++) out.push(alpha * ys[i] + (1 - alpha) * out[i - 1]);
  return out;
}

// Classify a series into improving / declining / stable / insufficient-data.
export function trendDirection(ys, theta = 0.05) {
  if (!ys || ys.length < 2) return 'insufficient-data';
  const m = slope(ys);
  const rel = m / ((mean(ys) ?? 0) + 1e-9);
  if (rel > theta) return 'improving';
  if (rel < -theta) return 'declining';
  return 'stable';
}

// Absolute-slope trend classifier — for series with a large baseline (e.g. contest
// ratings ~1500) where a relative threshold would call real gains "stable". Threshold
// is in the series' own units (e.g. rating points per contest).
export function slopeTrend(ys, threshold = 1) {
  if (!ys || ys.length < 2) return 'insufficient-data';
  const m = slope(ys);
  if (m > threshold) return 'improving';
  if (m < -threshold) return 'declining';
  return 'stable';
}

export function daysBetween(fromTs, toTs = Date.now()) {
  if (fromTs == null) return null;
  return Math.floor((toTs - fromTs) / 86_400_000);
}

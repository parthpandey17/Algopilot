// Unit tests for the shared statistical primitives (the math both engines rely on).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  safeDiv, clamp, mean, median, stddev, saturate, recencyFactor, cv, slope,
  trendDirection, slopeTrend, daysBetween,
} from '../src/shared/utils/stats.js';

test('safeDiv guards divide-by-zero', () => {
  assert.equal(safeDiv(4, 2), 2);
  assert.equal(safeDiv(1, 0), null);
  assert.equal(safeDiv(1, null), null);
});

test('clamp bounds values', () => {
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(-1, 0, 10), 0);
  assert.equal(clamp(99, 0, 10), 10);
});

test('mean/median/stddev', () => {
  assert.equal(mean([2, 4, 6]), 4);
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([1, 2, 3, 4]), 2.5);
  assert.equal(stddev([5, 5, 5]), 0);
  assert.ok(stddev([1, 2, 3]) > 0);
});

test('saturate gives diminishing returns in [0,1)', () => {
  assert.equal(saturate(0, 8), 0);
  const a = saturate(8, 8); // 0.5
  assert.ok(Math.abs(a - 0.5) < 1e-9);
  assert.ok(saturate(120, 8) > 0.9 && saturate(120, 8) < 1);
});

test('recencyFactor halves at the half-life', () => {
  assert.ok(Math.abs(recencyFactor(60, 60) - 0.5) < 1e-9);
  assert.ok(Math.abs(recencyFactor(120, 60) - 0.25) < 1e-9);
  assert.equal(recencyFactor(null, 60), 0.5); // neutral when unknown
});

test('cv is 0 for steady series', () => {
  assert.equal(cv([4, 4, 4]), 0);
  assert.ok(cv([0, 0, 10]) > 0);
});

test('slope + trend classifiers', () => {
  assert.ok(slope([1, 2, 3]) > 0);
  assert.equal(trendDirection([1, 1, 1]), 'stable');
  assert.equal(trendDirection([1]), 'insufficient-data');
  // slopeTrend uses an ABSOLUTE threshold — right for rating series with big baselines
  assert.equal(slopeTrend([1490, 1500], 5), 'improving');
  assert.equal(slopeTrend([1500, 1490], 5), 'declining');
  assert.equal(slopeTrend([1500, 1502], 5), 'stable');
});

test('daysBetween', () => {
  assert.equal(daysBetween(null), null);
  assert.equal(daysBetween(Date.now() - 2 * 86_400_000), 2);
});

// Demo (Guest Mode) fixture tests — demo data is computed through the REAL engines,
// so it must be shape-identical to live analytics.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoData } from '../src/demo/fixtures.js';

test('demo LeetCode analytics have live shape + computed weakness/classification', () => {
  const d = demoData();
  assert.equal(d.leetcode.analytics.platform, 'leetcode');
  assert.equal(d.leetcode.analytics.totals.solved.total, 425);
  assert.ok(d.leetcode.analytics.weakTopics.length > 0);
  assert.ok(d.leetcode.analytics.topicClassification.strong.includes('array'));
});

test('demo Codeforces analytics: histogram, zones, weak tags, contests', () => {
  const d = demoData();
  assert.equal(d.codeforces.analytics.platform, 'codeforces');
  assert.equal(d.codeforces.analytics.ratingHistogram.length, 28);
  assert.ok(d.codeforces.analytics.weakTags.some((w) => w.tag === 'graphs'));
  assert.equal(d.codeforces.contests.trends.contestsAttended, 3);
});

test('demo history series present and memoized', () => {
  const d = demoData();
  assert.equal(d.leetcode.history.length, 8);
  assert.equal(d.codeforces.history.length, 8);
  assert.equal(demoData(), d); // memoized reference
});

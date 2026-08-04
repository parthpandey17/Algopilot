import { test, expect } from 'vitest';
import { reasonText } from '../src/components/analytics/ai/reasonText.js';

test('maps fallback reasons to honest, plain sentences', () => {
  expect(reasonText(null)).toBe(null);
  expect(reasonText('rate_limited')).toMatch(/today.?s AI limit/i);
  expect(reasonText('budget_exceeded')).toMatch(/budget/i);
  expect(reasonText('ai_error')).toMatch(/temporarily unavailable/i);
  expect(reasonText('grounding_failed:contains_url')).toMatch(/accuracy check/i);
  expect(reasonText('something_new')).toMatch(/generated from your stats/i);
});

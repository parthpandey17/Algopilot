import { test, expect } from 'vitest';
import { bandOf } from '../src/components/ui/ConfidenceBar.jsx';
import { bandColor } from '../src/lib/themeColors.js';

test('confidence bands: >=70 strong, >=50 stretch, else weak', () => {
  expect(bandOf(94)).toBe('strong');
  expect(bandOf(70)).toBe('strong');
  expect(bandOf(55)).toBe('stretch');
  expect(bandOf(33)).toBe('weak');
});

test('bandColor picks the matching token (fallbacks in jsdom)', () => {
  expect(bandColor(94)).toContain('34 168 118'); // strong
  expect(bandColor(55)).toContain('214 145 40'); // stretch
  expect(bandColor(10)).toContain('220 60 70');  // weak
});

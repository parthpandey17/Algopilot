import { test, expect, beforeEach } from 'vitest';
import { getAccessToken, setAccessToken, clearAccessToken, onTokenChange } from '../src/lib/authToken.js';

beforeEach(() => clearAccessToken());

test('set/get/clear + change subscription', () => {
  const seen = [];
  const off = onTokenChange((t) => seen.push(t));
  setAccessToken('a');
  expect(getAccessToken()).toBe('a');
  clearAccessToken();
  expect(getAccessToken()).toBe(null);
  off();
  setAccessToken('b'); // no longer observed
  expect(seen).toEqual(['a', null]);
});

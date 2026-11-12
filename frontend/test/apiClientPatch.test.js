import { test, expect, beforeEach, vi } from 'vitest';
import { api } from '../src/lib/apiClient.js';
import { clearAccessToken } from '../src/lib/authToken.js';

const res = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
beforeEach(() => { clearAccessToken(); vi.restoreAllMocks(); });

test('api.patch sends a PATCH with a JSON body and unwraps {data}', async () => {
  global.fetch = vi.fn(async () => res(200, { data: { ok: true } }));
  const out = await api.patch('/platforms/codeforces/ai/plan', { dailyMinutes: 30 });
  expect(out).toEqual({ ok: true });
  const [, opts] = global.fetch.mock.calls[0];
  expect(opts.method).toBe('PATCH');
  expect(JSON.parse(opts.body)).toEqual({ dailyMinutes: 30 });
  expect(opts.headers['Content-Type']).toBe('application/json');
});

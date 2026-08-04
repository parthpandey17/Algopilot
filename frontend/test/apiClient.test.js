import { describe, test, expect, beforeEach, vi } from 'vitest';
import { api, ApiError } from '../src/lib/apiClient.js';
import { setAccessToken, getAccessToken, clearAccessToken } from '../src/lib/authToken.js';

const res = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

beforeEach(() => { clearAccessToken(); vi.restoreAllMocks(); });

describe('apiClient', () => {
  test('unwraps the {data} envelope on success', async () => {
    global.fetch = vi.fn(async () => res(200, { data: { x: 1 } }));
    await expect(api.get('/thing')).resolves.toEqual({ x: 1 });
  });

  test('throws a typed ApiError from the {error} envelope', async () => {
    global.fetch = vi.fn(async () => res(400, { error: { code: 'VALIDATION_ERROR', message: 'bad input', requestId: 'r1' } }));
    await expect(api.get('/thing')).rejects.toMatchObject({ code: 'VALIDATION_ERROR', status: 400, requestId: 'r1' });
    await expect(api.get('/thing')).rejects.toBeInstanceOf(ApiError);
  });

  test('attaches the bearer token when present', async () => {
    setAccessToken('tok123');
    global.fetch = vi.fn(async () => res(200, { data: 'ok' }));
    await api.get('/secure');
    const headers = global.fetch.mock.calls[0][1].headers;
    expect(headers.Authorization).toBe('Bearer tok123');
  });

  test('on TOKEN_EXPIRED it refreshes once, then retries the original request', async () => {
    setAccessToken('old');
    let meCalls = 0;
    global.fetch = vi.fn(async (url) => {
      if (String(url).endsWith('/auth/refresh')) return res(200, { data: { accessToken: 'fresh' } });
      meCalls += 1;
      return meCalls === 1 ? res(401, { error: { code: 'TOKEN_EXPIRED' } }) : res(200, { data: { id: 'u1' } });
    });
    const data = await api.get('/me');
    expect(data).toEqual({ id: 'u1' });
    expect(getAccessToken()).toBe('fresh'); // refresh stored the new token
    expect(meCalls).toBe(2);                 // original + one retry
  });
});

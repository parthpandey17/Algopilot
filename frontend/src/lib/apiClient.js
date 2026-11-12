// API client — a thin fetch wrapper that:
//  • sends credentials (so the refresh cookie rides along),
//  • attaches the in-memory access token,
//  • parses the backend's uniform envelope ({ data } | { error }),
//  • transparently refreshes ONCE on an expired access token, then retries.
// Every network call in the app goes through here, so auth + error handling live in one
// place and components can rely on getting either data or a typed ApiError.
import { getAccessToken, setAccessToken, clearAccessToken } from './authToken.js';

const BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export class ApiError extends Error {
  constructor({ code, message, status, details, requestId }) {
    super(message || code || 'Request failed');
    this.code = code; this.status = status; this.details = details; this.requestId = requestId;
  }
}

let refreshing = null; // de-dupes concurrent refreshes into one in-flight promise

async function doRefresh() {
  refreshing ??= (async () => {
    try {
      const res = await fetch(`${BASE}/auth/refresh`, { method: 'POST', credentials: 'include' });
      if (!res.ok) { clearAccessToken(); return false; }
      const body = await res.json().catch(() => null);
      const token = body?.data?.accessToken;
      if (token) { setAccessToken(token); return true; }
      clearAccessToken(); return false;
    } finally { refreshing = null; }
  })();
  return refreshing;
}

async function raw(path, { method = 'GET', body, headers = {}, _retried = false } = {}) {
  const token = getAccessToken();
  const res = await fetch(`${BASE}${path}`, {
    method,
    credentials: 'include',
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let payload = null;
  try { payload = await res.json(); } catch { /* empty body */ }

  if (res.ok) return payload?.data ?? payload ?? null;

  const err = payload?.error ?? {};
  // Expired access token → refresh once, then replay the original request.
  if (res.status === 401 && err.code === 'TOKEN_EXPIRED' && !_retried) {
    if (await doRefresh()) return raw(path, { method, body, headers, _retried: true });
  }
  throw new ApiError({ code: err.code, message: err.message, status: res.status, details: err.details, requestId: err.requestId });
}

export const api = {
  get: (p, opts) => raw(p, { ...opts, method: 'GET' }),
  post: (p, body, opts) => raw(p, { ...opts, method: 'POST', body }),
  patch: (p, body, opts) => raw(p, { ...opts, method: 'PATCH', body }),
  del: (p, opts) => raw(p, { ...opts, method: 'DELETE' }),
  refresh: doRefresh,
  base: BASE,
};
export default api;

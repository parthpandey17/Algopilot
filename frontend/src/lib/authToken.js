// In-memory access-token store.
// WHY in-memory (not localStorage): the short-lived access token is kept in JS memory
// only; the durable session lives in the httpOnly refresh cookie the browser stores.
// This keeps the access token out of reach of XSS-readable storage. A page reload starts
// with no access token and silently refreshes via the cookie (see apiClient).
let accessToken = null;
const listeners = new Set();

export function getAccessToken() { return accessToken; }
export function setAccessToken(token) { accessToken = token ?? null; listeners.forEach((l) => l(accessToken)); }
export function clearAccessToken() { setAccessToken(null); }
export function onTokenChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

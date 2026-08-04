// HTTP client with timeout + bounded retry (Phase 4/8).
// WHY: judge APIs are flaky. This wraps fetch with a timeout and exponential-backoff
// retries on transient failures (network / 5xx / 429), and throws an UpstreamError on
// permanent failure so the sync job surfaces a clean reason. It is INJECTED into
// adapters so tests can pass a fake client returning fixtures (no network needed).

import { UpstreamError } from '../errors/AppError.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class HttpClient {
  constructor({ timeoutMs = 10_000, retries = 2, baseBackoffMs = 300 } = {}) {
    this.timeoutMs = timeoutMs;
    this.retries = retries;
    this.baseBackoffMs = baseBackoffMs;
  }

  async request(url, { method = 'GET', headers = {}, body = null } = {}) {
    let lastErr;
    for (let attempt = 0; attempt <= this.retries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        const res = await fetch(url, { method, headers, body, signal: controller.signal });
        clearTimeout(timer);
        // Retry transient server/rate-limit statuses.
        if (res.status >= 500 || res.status === 429) {
          throw new UpstreamError(`Upstream responded ${res.status}`);
        }
        if (!res.ok) {
          // 4xx (e.g. 404 unknown handle) is NOT retried — surface immediately.
          throw new UpstreamError(`Upstream responded ${res.status}`, { status: res.status });
        }
        return res;
      } catch (err) {
        clearTimeout(timer);
        lastErr = err;
        const isPermanent = err instanceof UpstreamError && err.details?.status && err.details.status < 500 && err.details.status !== 429;
        if (isPermanent || attempt === this.retries) break;
        await sleep(this.baseBackoffMs * 2 ** attempt);
      }
    }
    if (lastErr instanceof UpstreamError) throw lastErr;
    throw new UpstreamError(`Request failed: ${lastErr?.message ?? 'unknown error'}`);
  }

  async json(url, opts) {
    const res = await this.request(url, opts);
    return res.json();
  }

  async postJson(url, payload, headers = {}) {
    return this.json(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(payload),
    });
  }
}

export const httpClient = new HttpClient();
export default httpClient;

// Soft per-user daily AI request limiter. In-memory (resets on restart — acceptable
// for v1; the monthly TOKEN budget in ai_usage is the durable cost guard). Over-limit
// does NOT error: the service returns a deterministic report (HTTP 200) instead.
export class AiRateLimiter {
  constructor({ dailyLimit }) { this.dailyLimit = dailyLimit; this.map = new Map(); }
  _today() { return new Date().toISOString().slice(0, 10); }
  allow(userId) {
    const key = String(userId);
    const today = this._today();
    const cur = this.map.get(key);
    if (!cur || cur.day !== today) return true;
    return cur.count < this.dailyLimit;
  }
  record(userId) {
    const key = String(userId);
    const today = this._today();
    const cur = this.map.get(key);
    if (!cur || cur.day !== today) this.map.set(key, { day: today, count: 1 });
    else cur.count += 1;
  }
}
export default AiRateLimiter;

// MemoryTtlCache — the v1 CacheProvider implementation.
// WHY: Phase decisions said "in-memory TTL cache, no Redis in v1, but behind an
// interface." This gives us fast reads with three safety properties:
//   1) TTL expiry      — entries auto-expire (lazily on read + a periodic sweep).
//   2) LRU cap         — a max entry count with oldest-eviction prevents unbounded
//                        memory growth (a Map preserves insertion order; on read we
//                        re-insert the key to mark it most-recently-used).
//   3) prefix delete   — delByPrefix powers fingerprint/analytics invalidation.
// Note: this cache is per-process. Behind multiple replicas each has its own copy;
// that's acceptable for v1 (documented) and is exactly what Redis would later fix.

import { CacheProvider } from './CacheProvider.js';

export class MemoryTtlCache extends CacheProvider {
  constructor({ maxEntries = 5000, sweepIntervalMs = 60_000 } = {}) {
    super();
    this._store = new Map(); // key -> { value, expiresAt }  (Infinity = no expiry)
    this._maxEntries = maxEntries;
    this._hits = 0;
    this._misses = 0;

    // Periodic sweep removes expired keys even if they're never read again.
    // unref() so this timer never keeps the process alive on its own.
    this._sweepTimer = setInterval(() => this._sweep(), sweepIntervalMs);
    this._sweepTimer.unref?.();
  }

  async get(key) {
    const entry = this._store.get(key);
    if (!entry) {
      this._misses++;
      return null;
    }
    if (entry.expiresAt <= Date.now()) {
      this._store.delete(key);
      this._misses++;
      return null;
    }
    // Mark most-recently-used: delete + re-set moves it to the end of the Map.
    this._store.delete(key);
    this._store.set(key, entry);
    this._hits++;
    return entry.value;
  }

  async set(key, value, ttlSeconds) {
    const expiresAt = ttlSeconds && ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : Infinity;

    // Evict oldest if at capacity and inserting a brand-new key.
    if (!this._store.has(key) && this._store.size >= this._maxEntries) {
      const oldestKey = this._store.keys().next().value;
      if (oldestKey !== undefined) this._store.delete(oldestKey);
    }
    this._store.set(key, { value, expiresAt });
  }

  async del(key) {
    this._store.delete(key);
  }

  async delByPrefix(prefix) {
    let removed = 0;
    for (const key of this._store.keys()) {
      if (key.startsWith(prefix)) {
        this._store.delete(key);
        removed++;
      }
    }
    return removed;
  }

  async clear() {
    this._store.clear();
  }

  async stop() {
    clearInterval(this._sweepTimer);
  }

  // Observability helper (used by /ready and future metrics).
  stats() {
    return { size: this._store.size, hits: this._hits, misses: this._misses, maxEntries: this._maxEntries };
  }

  _sweep() {
    const now = Date.now();
    for (const [key, entry] of this._store) {
      if (entry.expiresAt <= now) this._store.delete(key);
    }
  }
}

export default MemoryTtlCache;

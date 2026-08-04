// Cache wiring (composition).
// WHY: the ONLY place that picks a concrete cache. Everything else imports `cache`
// (typed as CacheProvider). To move to Redis later, construct a RedisCache here and
// nothing else in the codebase changes.

import { MemoryTtlCache } from './MemoryTtlCache.js';
import { config } from '../../config/index.js';

export const cache = new MemoryTtlCache({
  maxEntries: config.CACHE_MAX_ENTRIES,
  sweepIntervalMs: config.CACHE_SWEEP_INTERVAL_MS,
});

export { CacheProvider } from './CacheProvider.js';
export { MemoryTtlCache } from './MemoryTtlCache.js';
export default cache;

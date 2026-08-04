// CacheProvider PORT (interface contract).
// WHY: every part of the app that caches talks to THIS shape, never to a concrete
// implementation. v1 provides MemoryTtlCache; swapping to Redis later means writing
// a RedisCache with the same methods and changing one wiring line — zero call-site
// changes. Methods are async on purpose so a network-backed cache (Redis) is a
// drop-in without turning sync calls into async everywhere.
//
// Contract:
//   get(key)                 -> value | null
//   set(key, value, ttlSec?) -> void      (ttl omitted/0 => no expiry)
//   del(key)                 -> void
//   delByPrefix(prefix)      -> number     (count removed; used for invalidation)
//   clear()                  -> void
//   stop()                   -> void       (release timers/connections)

export class CacheProvider {
  // eslint-disable-next-line no-unused-vars
  async get(key) {
    throw new Error('CacheProvider.get not implemented');
  }

  // eslint-disable-next-line no-unused-vars
  async set(key, value, ttlSeconds) {
    throw new Error('CacheProvider.set not implemented');
  }

  // eslint-disable-next-line no-unused-vars
  async del(key) {
    throw new Error('CacheProvider.del not implemented');
  }

  // eslint-disable-next-line no-unused-vars
  async delByPrefix(prefix) {
    throw new Error('CacheProvider.delByPrefix not implemented');
  }

  async clear() {
    throw new Error('CacheProvider.clear not implemented');
  }

  async stop() {
    /* no-op by default */
  }
}

export default CacheProvider;

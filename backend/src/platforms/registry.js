// Platform registry.
// WHY: the single lookup table mapping a platform key -> its adapter. Core code
// resolves adapters here and NEVER uses switch(platform). Registering an adapter is
// the ONLY integration step for a new platform (plus its own module code).
//
// `PLANNED` lists platforms we intend to support; /platforms/available reports a
// planned platform as "coming-soon" until its adapter is actually registered, at
// which point it automatically becomes "live". Nothing else changes.

const adapters = new Map();

// Intended platforms (v1 targets + future). Registered ones override as "live".
export const PLANNED = [
  { key: 'leetcode', displayName: 'LeetCode' },
  { key: 'codeforces', displayName: 'Codeforces' },
];

export function registerPlatform(adapter) {
  if (!adapter?.key) throw new Error('Adapter must expose a key');
  adapters.set(adapter.key, adapter);
  return adapter;
}

export function getPlatform(key) {
  return adapters.get(key) ?? null;
}

export function isRegistered(key) {
  return adapters.has(key);
}

export function listPlatforms() {
  return [...adapters.values()];
}

// Merge registered (live) + planned (coming-soon) for the /platforms/available API.
export function availablePlatforms() {
  const live = listPlatforms().map((a) => ({
    key: a.key,
    displayName: a.displayName,
    status: 'live',
    capabilities: a.capabilities,
  }));
  const liveKeys = new Set(live.map((p) => p.key));
  const coming = PLANNED.filter((p) => !liveKeys.has(p.key)).map((p) => ({
    key: p.key,
    displayName: p.displayName,
    status: 'coming-soon',
    capabilities: null,
  }));
  return [...live, ...coming];
}

// Test/reset helper (used by unit tests to register fakes in isolation).
export function _resetRegistry() {
  adapters.clear();
}

export default { registerPlatform, getPlatform, isRegistered, listPlatforms, availablePlatforms, PLANNED };

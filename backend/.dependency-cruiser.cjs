// dependency-cruiser ruleset — makes the architecture's core constraints STRUCTURAL,
// enforced in CI rather than by convention (Phase 2/3 decisions).
//
// The rules encode:
//   1. Platform isolation: leetcode and codeforces must NEVER import each other.
//   2. Kernel purity: shared/** must not reach into a platform's internals (it may only
//      use the platform ABSTRACTION — registry + PlatformAdapter contract).
//   3. Platform modules must not depend on the AI layer (dependency points one way).
//   4. No circular dependencies anywhere.
// A violation fails the build, so "you can't accidentally couple the platforms" is a
// guarantee the CI checks, not a hope.

module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Circular dependencies make reasoning + testing brittle.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'platform-isolation-lc-cf',
      severity: 'error',
      comment: 'LeetCode must not import Codeforces (platform isolation).',
      from: { path: '^src/platforms/leetcode/' },
      to: { path: '^src/platforms/codeforces/' },
    },
    {
      name: 'platform-isolation-cf-lc',
      severity: 'error',
      comment: 'Codeforces must not import LeetCode (platform isolation).',
      from: { path: '^src/platforms/codeforces/' },
      to: { path: '^src/platforms/leetcode/' },
    },
    {
      name: 'kernel-purity',
      severity: 'error',
      comment:
        'shared/** may use the platform ABSTRACTION (registry, PlatformAdapter) but must ' +
        'not import a concrete platform module.',
      from: { path: '^src/shared/' },
      to: {
        path: '^src/platforms/(leetcode|codeforces)/',
      },
    },
    {
      name: 'platforms-independent-of-ai',
      severity: 'error',
      comment: 'Platform modules must not depend on the AI layer (one-way dependency).',
      from: { path: '^src/platforms/' },
      to: { path: '^src/ai/' },
    },
    {
      name: 'no-orphans',
      severity: 'warn',
      comment: 'Dead modules are usually a mistake.',
      from: { orphan: true, pathNot: '\\.d\\.ts$' },
      to: {},
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: false,
    includeOnly: '^src/',
    reporterOptions: {
      text: { highlightFocused: true },
    },
  },
};

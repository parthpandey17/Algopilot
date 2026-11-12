// Topic prerequisite graph (Feature 1 — preparation plans).
// WHY deterministic & curated: a learning plan must teach prerequisites before the
// topics that depend on them (e.g. recursion before dynamic programming). Letting the
// LLM decide ordering would risk ungrounded or inconsistent sequences. Instead we encode
// a small, vetted dependency graph per platform taxonomy and derive the learning order
// with a stable topological sort. The AI never changes the sequence; it only narrates.
//
// Keys/values are platform-specific tag identifiers (LeetCode slugs vs Codeforces tag
// names), honoring the platform-isolation constraint. A tag absent from the map simply
// has no prerequisites.

const LEETCODE = {
  'dynamic-programming': ['recursion', 'array'],
  recursion: ['array'],
  backtracking: ['recursion'],
  graph: ['depth-first-search', 'breadth-first-search'],
  'depth-first-search': ['recursion'],
  'breadth-first-search': ['queue'],
  tree: ['recursion'],
  'binary-tree': ['tree'],
  'binary-search-tree': ['tree', 'binary-search'],
  trie: ['tree'],
  'union-find': ['graph'],
  'topological-sort': ['graph'],
  'shortest-path': ['graph'],
  'binary-search': ['array', 'sorting'],
  'two-pointers': ['array'],
  'sliding-window': ['two-pointers'],
  'heap-priority-queue': ['tree'],
  'monotonic-stack': ['stack'],
  greedy: ['sorting'],
  'bit-manipulation': ['math'],
};

const CODEFORCES = {
  dp: ['recursion', 'implementation'],
  recursion: ['implementation'],
  graphs: ['dfs and similar'],
  'dfs and similar': ['recursion'],
  trees: ['dfs and similar'],
  'shortest paths': ['graphs'],
  'binary search': ['sortings'],
  'two pointers': ['sortings'],
  'data structures': ['implementation'],
  'disjoint set union': ['graphs'],
  bitmasks: ['dp'],
  combinatorics: ['math'],
  'number theory': ['math'],
  'constructive algorithms': ['greedy'],
  greedy: ['sortings'],
  strings: ['implementation'],
};

const TABLES = { leetcode: LEETCODE, codeforces: CODEFORCES };

// Prerequisites of a single tag on a platform (empty if unknown/none).
export function prerequisitesFor(platform, tag) {
  return TABLES[platform]?.[tag] ?? [];
}

// Stable topological order over ONLY the selected tags. Prerequisites that are themselves
// in the selection are pulled in front of their dependents; everything else keeps the
// caller's incoming order (which is weakness rank). Cycles (shouldn't occur in curated
// data) are broken deterministically by falling back to input order.
export function orderByPrerequisites(platform, tags) {
  const selected = tags.filter((t, i) => tags.indexOf(t) === i); // de-dupe, keep order
  const inSel = new Set(selected);
  const indexOf = new Map(selected.map((t, i) => [t, i]));
  const visited = new Set();
  const temp = new Set();
  const out = [];

  const visit = (tag) => {
    if (visited.has(tag) || !inSel.has(tag)) return;
    if (temp.has(tag)) return; // cycle guard
    temp.add(tag);
    // Visit prerequisites that are part of the selection first, in their own input order.
    const prereqs = prerequisitesFor(platform, tag)
      .filter((p) => inSel.has(p))
      .sort((a, b) => indexOf.get(a) - indexOf.get(b));
    for (const p of prereqs) visit(p);
    temp.delete(tag);
    visited.add(tag);
    out.push(tag);
  };

  for (const tag of selected) visit(tag);
  return out;
}

export default { prerequisitesFor, orderByPrerequisites };

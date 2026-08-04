// Curated resource catalog (Phase 6 §resources).
// WHY curated, not AI-generated: the AI must NEVER invent URLs (hallucinated links are
// a classic failure mode). Resources come from this vetted map only. Tags that aren't
// in the map fall back to a platform-generic set, so every weak area still gets links.
//
// Keys are platform-specific tag identifiers (LeetCode slugs vs Codeforces tag names),
// honoring the platform-isolation constraint.

const LEETCODE = {
  'dynamic-programming': [
    { title: 'LeetCode Explore: Dynamic Programming', url: 'https://leetcode.com/explore/learn/card/dynamic-programming/', type: 'course' },
    { title: 'DP patterns for interviews', url: 'https://leetcode.com/discuss/study-guide/458695/dynamic-programming-patterns', type: 'guide' },
  ],
  graph: [
    { title: 'LeetCode Explore: Graph', url: 'https://leetcode.com/explore/learn/card/graph/', type: 'course' },
  ],
  'binary-search': [
    { title: 'Binary Search template guide', url: 'https://leetcode.com/discuss/study-guide/786126/', type: 'guide' },
  ],
  tree: [
    { title: 'LeetCode Explore: Binary Tree', url: 'https://leetcode.com/explore/learn/card/data-structure-tree/', type: 'course' },
  ],
  backtracking: [
    { title: 'Backtracking pattern', url: 'https://leetcode.com/discuss/study-guide/1405817/backtracking-summary', type: 'guide' },
  ],
};

const CODEFORCES = {
  dp: [
    { title: 'CF EDU: DP', url: 'https://codeforces.com/edu/courses', type: 'course' },
    { title: 'DP problem list (A2OJ-style ladders)', url: 'https://codeforces.com/problemset?tags=dp', type: 'practice' },
  ],
  graphs: [
    { title: 'CF problemset: graphs', url: 'https://codeforces.com/problemset?tags=graphs', type: 'practice' },
  ],
  'dfs and similar': [
    { title: 'CF problemset: dfs and similar', url: 'https://codeforces.com/problemset?tags=dfs%20and%20similar', type: 'practice' },
  ],
  greedy: [
    { title: 'CF problemset: greedy', url: 'https://codeforces.com/problemset?tags=greedy', type: 'practice' },
  ],
  math: [
    { title: 'CF problemset: math', url: 'https://codeforces.com/problemset?tags=math', type: 'practice' },
  ],
  'data structures': [
    { title: 'CF EDU: Data Structures', url: 'https://codeforces.com/edu/courses', type: 'course' },
  ],
};

const GENERIC = {
  leetcode: [{ title: 'LeetCode Explore', url: 'https://leetcode.com/explore/', type: 'course' }],
  codeforces: [{ title: 'Codeforces problemset', url: 'https://codeforces.com/problemset', type: 'practice' }],
};

const TABLES = { leetcode: LEETCODE, codeforces: CODEFORCES };

// Return curated resources for one tag on one platform (generic fallback if unknown).
export function resourcesForTag(platform, tag) {
  const table = TABLES[platform] ?? {};
  return table[tag] ?? GENERIC[platform] ?? [];
}

// Attach resources to each weak item, keyed by tag.
export function resourcesForItems(platform, weakItems = []) {
  const out = {};
  for (const item of weakItems) out[item.tag] = resourcesForTag(platform, item.tag);
  return out;
}

// The full set of allowed URLs (used by the grounding guardrail to reject any URL the
// AI might emit that isn't curated).
export function allowedUrls(platform) {
  const urls = new Set();
  for (const list of Object.values(TABLES[platform] ?? {})) for (const r of list) urls.add(r.url);
  for (const r of GENERIC[platform] ?? []) urls.add(r.url);
  return urls;
}

export default { resourcesForTag, resourcesForItems, allowedUrls };

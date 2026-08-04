// Codeforces normalize: raw REST -> canonical NormalizedProfile.
// WHY here: the only place that understands Codeforces' response shape. Unlike
// LeetCode, CF's user.status gives EVERY submission with tags + problem rating +
// verdict + timestamp, so we can compute REAL per-tag accuracy/attempts/recency and
// per-rating solve rates — no estimation needed here.

export function normalizeCodeforces(raw) {
  const u = raw.user;
  const subs = raw.submissions ?? [];

  const solvedSet = new Set();       // "contestId-index" of AC problems (distinct)
  const attemptedSet = new Set();
  const byRating = new Map();        // rating -> { solved:Set, attempted:Set }
  const tagAgg = new Map();          // tag -> aggregates
  const langCount = new Map();
  const calMap = new Map();          // date -> count
  let accepted = 0;

  const bump = (map, key, init) => { if (!map.has(key)) map.set(key, init()); return map.get(key); };

  for (const s of subs) {
    const p = s.problem ?? {};
    const pid = `${p.contestId ?? 'x'}-${p.index ?? '?'}`;
    const isAC = s.verdict === 'OK';
    const dateStr = new Date(s.creationTimeSeconds * 1000).toISOString().slice(0, 10);
    calMap.set(dateStr, (calMap.get(dateStr) ?? 0) + 1);
    if (s.programmingLanguage) langCount.set(s.programmingLanguage, (langCount.get(s.programmingLanguage) ?? 0) + 1);
    if (isAC) accepted++;

    attemptedSet.add(pid);
    const rating = p.rating;
    if (rating) {
      const rb = bump(byRating, rating, () => ({ solved: new Set(), attempted: new Set() }));
      rb.attempted.add(pid);
      if (isAC) rb.solved.add(pid);
    }

    for (const tg of p.tags ?? []) {
      const agg = bump(tagAgg, tg, () => ({ tag: tg, solvedSet: new Set(), totalSubs: 0, acceptedSubs: 0, ratings: [], maxSolvedRating: null, lastSolvedTs: null }));
      agg.totalSubs++;
      if (isAC) {
        agg.acceptedSubs++;
        if (!agg.solvedSet.has(pid)) {
          agg.solvedSet.add(pid);
          if (rating) { agg.ratings.push(rating); agg.maxSolvedRating = Math.max(agg.maxSolvedRating ?? 0, rating); }
        }
        agg.lastSolvedTs = Math.max(agg.lastSolvedTs ?? 0, s.creationTimeSeconds * 1000);
      }
    }
    if (isAC) solvedSet.add(pid);
  }

  const byRatingCounts = {};
  for (const [r, v] of byRating.entries()) byRatingCounts[r] = { solved: v.solved.size, attempted: v.attempted.size };

  const tags = [...tagAgg.values()].map((a) => ({
    tag: a.tag,
    count: a.solvedSet.size,
    attempts: a.totalSubs,
    accuracy: a.totalSubs ? a.acceptedSubs / a.totalSubs : null,
    avgRating: a.ratings.length ? Math.round(a.ratings.reduce((s, v) => s + v, 0) / a.ratings.length) : null,
    maxSolvedRating: a.maxSolvedRating,
    recencyDays: a.lastSolvedTs ? Math.floor((Date.now() - a.lastSolvedTs) / 86400000) : null,
    weeklyActivity: [],
  }));

  return {
    platform: 'codeforces',
    profile: {
      handle: u.handle,
      currentRating: u.rating ?? 0,
      maxRating: u.maxRating ?? 0,
      rank: u.rank ?? 'unrated',
      maxRank: u.maxRank ?? 'unrated',
      contribution: u.contribution ?? 0,
      friendsOfCount: u.friendOfCount ?? 0,
      avatar: u.titlePhoto ?? null,
    },
    problemsSolved: solvedSet.size,
    submissionStats: { accepted, total: subs.length },
    byRating: byRatingCounts,
    tags,
    languages: [...langCount.entries()].map(([lang, count]) => ({ lang, count })),
    calendar: [...calMap.entries()].map(([date, count]) => ({ date, count })),
    contests: (raw.contests ?? []).map((c) => ({
      contestId: c.contestId, name: c.contestName, date: new Date(c.ratingUpdateTimeSeconds * 1000).toISOString(),
      oldRating: c.oldRating, newRating: c.newRating, rank: c.rank,
    })),
  };
}
export default normalizeCodeforces;

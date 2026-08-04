// LeetCode normalize: raw GraphQL payload -> canonical NormalizedProfile.
// WHY here: this is the ONLY place that knows LeetCode's response shape. The analytics
// engine downstream is source-agnostic.
//
// Data-availability note (honest): LeetCode's PUBLIC API exposes per-tag SOLVED counts
// and overall acceptance, but NOT per-tag acceptance/attempts/last-solved timestamps.
// We populate what's available and leave the rest null (the engine flags those topics
// `partial` and falls back to neutral components). Fuller per-tag metrics would require
// authenticated submission history, which is out of scope by the public-data constraint.

const DIFF_KEY = { All: 'all', Easy: 'easy', Medium: 'medium', Hard: 'hard' };

export function normalizeLeetcode(raw) {
  const mu = raw.matchedUser;
  const ac = {};
  for (const row of mu.submitStatsGlobal.acSubmissionNum) {
    const k = DIFF_KEY[row.difficulty];
    if (k) ac[k] = { count: row.count, submissions: row.submissions };
  }
  const solved = {
    easy: ac.easy?.count ?? 0,
    medium: ac.medium?.count ?? 0,
    hard: ac.hard?.count ?? 0,
    total: ac.all?.count ?? 0,
  };
  const submissionStats = {
    totalAccepted: ac.all?.count ?? 0,
    totalSubmissions: ac.all?.submissions ?? 0,
  };

  // Calendar: LeetCode returns a JSON string of { epochSeconds: count }.
  let calendar = [];
  try {
    const cal = JSON.parse(mu.userCalendar?.submissionCalendar ?? '{}');
    calendar = Object.entries(cal).map(([sec, count]) => ({
      date: new Date(Number(sec) * 1000).toISOString().slice(0, 10),
      count: Number(count),
    }));
  } catch { calendar = []; }

  // Topics from tagProblemCounts (solved per tag). Merge the three difficulty groups.
  const tagMap = new Map();
  const groups = mu.tagProblemCounts ?? {};
  for (const group of ['fundamental', 'intermediate', 'advanced']) {
    for (const t of groups[group] ?? []) {
      const cur = tagMap.get(t.tagSlug) ?? { tag: t.tagSlug, solved: 0, emh: { easy: 0, medium: 0, hard: 0 } };
      cur.solved += t.problemsSolved;
      // Map LeetCode's difficulty grouping roughly onto E/M/H buckets.
      const bucket = group === 'fundamental' ? 'easy' : group === 'intermediate' ? 'medium' : 'hard';
      cur.emh[bucket] += t.problemsSolved;
      tagMap.set(t.tagSlug, cur);
    }
  }
  const topics = [...tagMap.values()].map((t) => ({
    tag: t.tag,
    solved: t.solved,
    emh: t.emh,
    // Not available from the public API — engine treats as partial:
    attempted: null,
    acceptance: null,
    averageAttempts: null,
    totalSubs: null,
    lastSolvedTs: null,
    weeklyActivity: [],
  }));

  const languages = (mu.languageProblemCount ?? []).map((l) => ({
    lang: l.languageName,
    count: l.problemsSolved,
  }));

  const recent = (raw.recentAcSubmissionList ?? []).map((s) => ({
    title: s.title,
    titleSlug: s.titleSlug,
    timestamp: Number(s.timestamp) * 1000,
    status: 'Accepted',
  }));

  const contests = (raw.userContestRankingHistory ?? [])
    .filter((c) => c.attended)
    .map((c) => ({
      title: c.contest?.title ?? null,
      date: c.contest?.startTime ? new Date(c.contest.startTime * 1000).toISOString() : null,
      rating: c.rating,
      ranking: c.ranking,
      problemsSolved: c.problemsSolved,
      totalProblems: c.totalProblems,
      finishTimeSeconds: c.finishTimeInSeconds,
    }));

  return {
    platform: 'leetcode',
    profile: {
      username: mu.username,
      avatar: mu.profile?.userAvatar ?? null,
      ranking: mu.profile?.ranking ?? null,
      reputation: mu.profile?.reputation ?? null,
      country: mu.profile?.countryName ?? null,
    },
    solved,
    submissionStats,
    calendar,
    languages,
    recent,
    topics,
    contests,
  };
}

export default normalizeLeetcode;

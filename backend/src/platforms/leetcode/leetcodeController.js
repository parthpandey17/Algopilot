// LeetCode read controllers. They read via req.dataSource (Live or, later, Demo) and
// return sections of the stored analytics — never recompute on the request path.
export async function dashboard(req, res, next) {
  try {
    const { data, meta } = await req.dataSource.getAnalytics(req.user.id, 'leetcode');
    res.json({
      data: {
        profile: data.profile,
        totals: data.totals,
        difficultyDistribution: data.difficultyDistribution,
        calendar: data.calendar,
        languages: data.languages,
        trends: data.trends,
        recentActivity: data.recentActivity,
      },
      meta,
    });
  } catch (err) { next(err); }
}

export async function topics(req, res, next) {
  try {
    const { data, meta } = await req.dataSource.getAnalytics(req.user.id, 'leetcode');
    res.json({ data: { topics: data.topics, classification: data.topicClassification }, meta });
  } catch (err) { next(err); }
}

export async function weakTopics(req, res, next) {
  try {
    const { data, meta } = await req.dataSource.getAnalytics(req.user.id, 'leetcode');
    res.json({ data: { weakTopics: data.weakTopics }, meta });
  } catch (err) { next(err); }
}

export async function contests(req, res, next) {
  try {
    const { data, meta } = await req.dataSource.getContests(req.user.id, 'leetcode');
    res.json({ data, meta });
  } catch (err) { next(err); }
}

export async function history(req, res, next) {
  try {
    const { data, meta } = await req.dataSource.getHistory(req.user.id, 'leetcode');
    res.json({ data, meta });
  } catch (err) { next(err); }
}

// Codeforces read controllers — read via req.dataSource, return sections.
export async function dashboard(req, res, next) {
  try {
    const { data, meta } = await req.dataSource.getAnalytics(req.user.id, 'codeforces');
    res.json({ data: {
      profile: data.profile, problemsSolved: data.problemsSolved, acceptanceRate: data.acceptanceRate,
      calendar: data.calendar, languages: data.languages, ratingHistogram: data.ratingHistogram,
    }, meta });
  } catch (err) { next(err); }
}
export async function topics(req, res, next) {
  try {
    const { data, meta } = await req.dataSource.getAnalytics(req.user.id, 'codeforces');
    res.json({ data: { tags: data.tags, classification: data.tagClassification }, meta });
  } catch (err) { next(err); }
}
export async function rating(req, res, next) {
  try {
    const { data, meta } = await req.dataSource.getAnalytics(req.user.id, 'codeforces');
    res.json({ data: { ratingHistogram: data.ratingHistogram, ratingStats: data.ratingStats, zones: data.zones }, meta });
  } catch (err) { next(err); }
}
export async function weakTopics(req, res, next) {
  try {
    const { data, meta } = await req.dataSource.getAnalytics(req.user.id, 'codeforces');
    res.json({ data: { weakTags: data.weakTags }, meta });
  } catch (err) { next(err); }
}
export async function contests(req, res, next) {
  try {
    const { data, meta } = await req.dataSource.getContests(req.user.id, 'codeforces');
    res.json({ data, meta });
  } catch (err) { next(err); }
}

export async function history(req, res, next) {
  try {
    const { data, meta } = await req.dataSource.getHistory(req.user.id, 'codeforces');
    res.json({ data, meta });
  } catch (err) { next(err); }
}

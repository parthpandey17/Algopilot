// Chat context builder (Feature 2).
// WHY: the chatbot must answer from the SAME authoritative facts as the coaching report
// and plan. This assembles a compact, grounded "facts" object from the deterministic
// base report, the user's current plan, and historical snapshots (for "am I improving?").
// Nothing here talks to the LLM — it only gathers ground truth that the service either
// answers from directly or passes to the model as constrained context.

// Compare the two most recent snapshots to tell which weak topics improved/regressed.
// A LOWER weakness score is better, so a negative delta = improvement.
function computeImprovement(snapshots = []) {
  const withScores = (snapshots || [])
    .filter((s) => Array.isArray(s.weakTopicScores) && s.weakTopicScores.length)
    .slice()
    .sort((a, b) => String(a.date ?? '').localeCompare(String(b.date ?? '')));
  if (withScores.length < 2) return null;

  const prev = withScores[withScores.length - 2];
  const curr = withScores[withScores.length - 1];
  const prevMap = new Map(prev.weakTopicScores.map((w) => [w.tag, w.weakness]));

  const improved = [];
  const regressed = [];
  for (const { tag, weakness } of curr.weakTopicScores) {
    if (!prevMap.has(tag)) continue;
    const delta = weakness - prevMap.get(tag);
    if (delta <= -3) improved.push({ tag, delta });
    else if (delta >= 3) regressed.push({ tag, delta });
  }
  // Topics that dropped OUT of the weak list entirely are a clear improvement.
  const currTags = new Set(curr.weakTopicScores.map((w) => w.tag));
  for (const { tag } of prev.weakTopicScores) if (!currTags.has(tag)) improved.push({ tag, delta: null, resolved: true });

  return { improved, regressed, from: prev.date ?? null, to: curr.date ?? null };
}

export function buildChatContext({ base, analytics, plan = null, snapshots = [] }) {
  const weak = (base.focusAreas ?? []).map((f) => ({
    tag: f.tag, rank: f.rank, confidence: f.confidence, weaknessScore: f.weaknessScore, reasons: f.reasons ?? [],
  }));
  const metricsByTag = {};
  const resourcesByTag = {};
  for (const f of base.focusAreas ?? []) { metricsByTag[f.tag] = f.metrics ?? {}; resourcesByTag[f.tag] = f.resources ?? []; }

  const hc = base.headlineContext ?? {};
  return {
    platform: base.platform,
    level: base.level,
    handle: analytics?.profile?.handle ?? analytics?.profile?.username ?? null,
    weak,
    strong: (base.strengths ?? []).map((s) => s.tag),
    metricsByTag,
    resourcesByTag,
    currentRating: hc.currentRating ?? null,
    totals: hc.totals ?? null,
    zones: hc.zones ?? null,
    hasPlan: Boolean(plan),
    plan: plan || null,
    improvement: computeImprovement(snapshots),
    knownTags: [...new Set([...(base.focusAreas ?? []).map((f) => f.tag), ...(base.strengths ?? []).map((s) => s.tag)])],
  };
}

// Every number the chatbot/LLM is allowed to state (for the grounding check), in raw and
// percent forms — mirrors the report grounding allow-list, extended with plan figures.
export function allowedNumbers(ctx) {
  const set = new Set();
  const add = (v) => {
    if (v == null || Number.isNaN(Number(v))) return;
    const n = Number(v);
    set.add(Math.round(n));
    set.add(Math.round(n * 100));
  };
  add(ctx.currentRating);
  if (ctx.totals) for (const v of Object.values(ctx.totals)) add(typeof v === 'object' ? null : v);
  for (const w of ctx.weak) { add(w.confidence); add(w.weaknessScore); add(w.rank); }
  for (const m of Object.values(ctx.metricsByTag)) {
    for (const v of Object.values(m)) {
      if (typeof v === 'number') add(v);
      else if (v && typeof v === 'object') for (const vv of Object.values(v)) add(vv);
    }
  }
  if (ctx.plan?.overview) { add(ctx.plan.overview.durationDays); add(ctx.plan.overview.dailyMinutes); add(ctx.plan.overview.totalMinutes); }
  for (const p of ctx.plan?.priorities ?? []) { add(p.allocationDays); add(p.allocationMinutes); add(p.targetProblems); }
  return set;
}

export default buildChatContext;

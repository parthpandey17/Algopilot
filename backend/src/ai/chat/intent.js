// Chat intent classifier (Feature 2).
// WHY deterministic classification first: the critical requirement is that factual
// questions ("what are my weak topics?", "am I improving?") are answered from the
// authoritative analytics WITHOUT the LLM, so they can never drift. This module maps a
// free-text message to an intent + extracted params using robust keyword/regex rules.
// Unknown phrasings fall through to `general`, which the service answers with a grounded
// LLM call (still validated). It is intentionally forgiving, not a full NLU.

export const INTENT = {
  WEAK_TOPICS: 'weak_topics',
  STRONG_TOPICS: 'strong_topics',
  WHY_WEAK: 'why_weak',
  STUDY_FIRST: 'study_first',
  IMPROVEMENT: 'improvement',
  NEXT_PROBLEMS: 'next_problems',
  CREATE_PLAN: 'create_plan',
  CUSTOMIZE_PLAN: 'customize_plan',
  GENERAL: 'general',
};

const GOAL_WORDS = [
  [/interview/, 'interview'],
  [/\bcontest\b/, 'contest'],
  [/competitive|rating|codeforces rating|cf rating/, 'competitive'],
];

// Pull a topic tag out of a message by matching against the known tag vocabulary
// (longest match first so "binary search tree" beats "tree"). Also accepts a couple of
// common aliases that differ from the stored tag id.
const ALIASES = [
  [/dynamic programming|\bdp\b/, ['dynamic-programming', 'dp']],
  [/graph/, ['graph', 'graphs']],
  [/\btrees?\b/, ['tree', 'trees']],
  [/binary search/, ['binary-search', 'binary search']],
  [/greedy/, ['greedy']],
  [/\bmath\b|number theory/, ['math', 'number theory']],
  [/backtrack/, ['backtracking']],
];

export function extractTags(message, knownTags = []) {
  const m = message.toLowerCase();
  const known = new Set(knownTags);
  const found = new Set();
  // direct tag-id / tag-name matches
  for (const tag of [...knownTags].sort((a, b) => b.length - a.length)) {
    if (tag && m.includes(tag.toLowerCase())) found.add(tag);
  }
  // alias matches, only if the aliased tag is actually in this profile's vocabulary
  for (const [re, candidates] of ALIASES) {
    if (re.test(m)) for (const c of candidates) if (known.has(c)) found.add(c);
  }
  return [...found];
}

function extractDailyMinutes(m) {
  let min = null;
  const mins = m.match(/(\d+)\s*(?:min|minute)/);
  if (mins) min = Number(mins[1]);
  const hrs = m.match(/(\d+(?:\.\d+)?)\s*(?:hour|hr)/);
  if (hrs) min = Math.round(Number(hrs[1]) * 60);
  if (/\bhalf an hour\b/.test(m)) min = 30;
  if (/\b(an|one)\s+hour\b/.test(m)) min = 60;
  return min;
}

function extractDuration(m) {
  const d = m.match(/(\d+)\s*-?\s*day/);
  if (d) return Number(d[1]);
  const w = m.match(/(\d+)\s*-?\s*week/);
  if (w) return Number(w[1]) * 7;
  return null;
}

function extractGoal(m) {
  for (const [re, goal] of GOAL_WORDS) if (re.test(m)) return goal;
  return null;
}

export function classify(message, knownTags = []) {
  const m = String(message || '').toLowerCase().trim();
  const tags = extractTags(m, knownTags);
  const dailyMinutes = extractDailyMinutes(m);
  const durationDays = extractDuration(m);
  const goal = extractGoal(m);
  const missed = m.match(/missed\s+(\d+)/);
  const missedDays = missed ? Number(missed[1]) : null;
  const params = { tags, dailyMinutes, durationDays, goal, missedDays };

  const mentionsPlan = /\bplan\b|schedule|roadmap|prepare|preparation/.test(m);
  const wantsCreate = /create|make|build|generate|give me|design|draft|set up|new/.test(m);
  const wantsChange = /adjust|update|change|modify|customi[sz]e|tailor|personali[sz]e|reduce|increase|less time|more time|focus more|spend more|spend less|rework|shorten|extend/.test(m);

  // Plan management
  if (missedDays != null && (mentionsPlan || /adjust|schedule/.test(m))) return { intent: INTENT.CUSTOMIZE_PLAN, params };
  if (mentionsPlan && wantsChange) return { intent: INTENT.CUSTOMIZE_PLAN, params };
  if (mentionsPlan && (wantsCreate || durationDays != null)) return { intent: INTENT.CREATE_PLAN, params };
  if ((wantsChange) && tags.length && /\bplan\b|schedule/.test(m)) return { intent: INTENT.CUSTOMIZE_PLAN, params };

  // Factual (answered without the LLM)
  if (/why/.test(m) && (/weak|struggl|bad at|hard for me/.test(m) || tags.length)) return { intent: INTENT.WHY_WEAK, params };
  // "am I improving / which topics improved" is a PROGRESS comparison; "how can I improve"
  // is advice (-> general). Only the comparison phrasings land here.
  if (/(am i (improving|getting better|better))|compared (with|to)|progress since|better than (before|last)|which (weak )?topics?( have| has)? improved|have i improved/.test(m)) {
    return { intent: INTENT.IMPROVEMENT, params };
  }
  if (/(strong|strength|good at|best topic|best area)/.test(m)) return { intent: INTENT.STRONG_TOPICS, params };
  if (/weak(est)?|struggl/.test(m) && /topic|area|what are|which|my/.test(m)) return { intent: INTENT.WEAK_TOPICS, params };
  if (/(which|what).*(first|start with|begin|study first|prioriti[sz]e)/.test(m) || /where (do|should) i start/.test(m)) return { intent: INTENT.STUDY_FIRST, params };
  if (/(recommend|suggest|next|what should i).*(problem|practice|solve)/.test(m) || /next \d+ problems/.test(m)) return { intent: INTENT.NEXT_PROBLEMS, params };

  return { intent: INTENT.GENERAL, params };
}

// Constraints for a NEW plan requested in chat ("create a 30-day plan ... interview").
export function planConstraintsFromParams(params = {}) {
  const c = {};
  if (params.durationDays != null) c.durationDays = params.durationDays;
  if (params.dailyMinutes != null) c.dailyMinutes = params.dailyMinutes;
  if (params.goal) c.goal = params.goal;
  if (params.tags?.length) c.prioritizeTags = params.tags;
  return c;
}

// Parse a conversational customization ("reduce time on graphs and give more to DP",
// "I have only 1 hour daily", "I missed 3 days") into a constraints PATCH. Clause-split
// so "more X and less Y" attributes each direction to the right tag. `existingDuration`
// lets "missed N days" shorten the remaining plan.
export function parsePlanPatch(message, knownTags = [], existingDuration = null) {
  const m = String(message || '').toLowerCase();
  const patch = {};
  const dm = extractDailyMinutes(m);
  if (dm != null) patch.dailyMinutes = dm;
  const dur = extractDuration(m);
  if (dur != null) patch.durationDays = dur;
  const goal = extractGoal(m);
  if (goal) patch.goal = goal;

  const missed = m.match(/missed\s+(\d+)/);
  if (missed && existingDuration) patch.durationDays = Math.max(3, existingDuration - Number(missed[1]));

  const prioritize = new Set();
  const deprioritize = new Set();
  const exclude = new Set();
  for (const clause of m.split(/\band\b|[,;.]/)) {
    const tags = extractTags(clause, knownTags);
    if (!tags.length) continue;
    const less = /less|reduce|decrease|spend less|cut|lower|de-?priorit/.test(clause);
    const drop = /exclude|remove|skip|drop|don'?t|stop/.test(clause);
    const more = /more|increase|focus|priorit|spend more|extra|emphasi[sz]e/.test(clause);
    for (const t of tags) {
      if (drop) exclude.add(t);
      else if (less) deprioritize.add(t);
      else if (more) prioritize.add(t);
    }
  }
  if (prioritize.size) patch.prioritizeTags = [...prioritize];
  if (deprioritize.size) patch.deprioritizeTags = [...deprioritize];
  if (exclude.size) patch.excludeTags = [...exclude];
  return patch;
}

export default classify;

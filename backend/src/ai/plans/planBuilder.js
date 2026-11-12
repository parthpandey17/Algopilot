// Deterministic preparation-plan builder (Feature 1).
// WHY this is the backbone (mirrors deterministic.js for reports): the ENTIRE plan
// structure — which topics, in what order, how many days, which difficulty band, the
// milestones and measurable targets — is computed here with ZERO AI, straight from the
// authoritative deterministic report + the user's constraints. The AI layer later only
// REPLACES prose strings (overview summary, per-topic "why", day details, next steps);
// it can never add a topic, reorder the sequence, change an allocation, or invent a
// number. So "AI narrates, the engine computes" holds for plans exactly as for reports,
// and a fully-valid plan exists even with no API key.

import { orderByPrerequisites } from './prerequisites.js';
import { resourcesForTag } from '../resources.js';

export const PLAN_LIMITS = Object.freeze({
  minDurationDays: 3,
  maxDurationDays: 90,
  minDailyMinutes: 15,
  maxDailyMinutes: 600,
  goals: ['interview', 'competitive', 'contest', 'general'],
  styles: ['balanced', 'theory-first', 'practice-first'],
  levels: ['beginner', 'intermediate', 'advanced', 'newbie', 'pupil-specialist', 'expert', 'candidate-master+'],
  maxTopics: 8,
});

export const PLAN_DEFAULTS = Object.freeze({
  durationDays: 30,
  dailyMinutes: 60,
  goal: 'general',
  language: null,
  prioritizeTags: [],
  deprioritizeTags: [],
  excludeTags: [],
  learningStyle: 'balanced',
  skillLevel: null,
});

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const DIFFICULTY_BANDS = ['fundamentals', 'core', 'intermediate', 'challenging'];

// Coerce arbitrary input into safe, bounded constraints. Unknown enum values fall back
// to the default; arrays are string-cleaned. This is the single source of plan bounds
// (the zod request schema mirrors it, but the builder never trusts its caller).
export function normalizeConstraints(raw = {}) {
  const c = { ...PLAN_DEFAULTS, ...(raw || {}) };
  const cleanTags = (v) => (Array.isArray(v) ? v.map((t) => String(t).trim()).filter(Boolean).slice(0, 20) : []);
  return {
    durationDays: clamp(Math.round(Number(c.durationDays) || PLAN_DEFAULTS.durationDays), PLAN_LIMITS.minDurationDays, PLAN_LIMITS.maxDurationDays),
    dailyMinutes: clamp(Math.round(Number(c.dailyMinutes) || PLAN_DEFAULTS.dailyMinutes), PLAN_LIMITS.minDailyMinutes, PLAN_LIMITS.maxDailyMinutes),
    goal: PLAN_LIMITS.goals.includes(c.goal) ? c.goal : PLAN_DEFAULTS.goal,
    language: c.language ? String(c.language).trim().slice(0, 30) : null,
    prioritizeTags: cleanTags(c.prioritizeTags),
    deprioritizeTags: cleanTags(c.deprioritizeTags),
    excludeTags: cleanTags(c.excludeTags),
    learningStyle: PLAN_LIMITS.styles.includes(c.learningStyle) ? c.learningStyle : PLAN_DEFAULTS.learningStyle,
    skillLevel: c.skillLevel && PLAN_LIMITS.levels.includes(c.skillLevel) ? c.skillLevel : null,
  };
}

// Integer day allocation that sums EXACTLY to durationDays, respecting a per-topic
// minimum where the budget allows, using the largest-remainder method for the rest.
function allocateDays(weights, totalDays, minEach) {
  const n = weights.length;
  if (n === 0) return [];
  // If we can't even give the minimum to everyone, degrade the minimum gracefully.
  const effMin = Math.min(minEach, Math.floor(totalDays / n));
  const sum = weights.reduce((s, w) => s + w, 0) || 1;
  const reserved = effMin * n;
  const flexible = Math.max(0, totalDays - reserved);
  const exact = weights.map((w) => effMin + (w / sum) * flexible);
  const floor = exact.map((x) => Math.floor(x));
  let remaining = totalDays - floor.reduce((s, x) => s + x, 0);
  const order = exact
    .map((x, i) => ({ i, frac: x - Math.floor(x) }))
    .sort((a, b) => b.frac - a.frac);
  const counts = [...floor];
  for (let k = 0; k < order.length && remaining > 0; k++) { counts[order[k].i] += 1; remaining -= 1; }
  // Any leftover (rounding) goes to the heaviest-weighted topic.
  while (remaining > 0) { counts[order[0].i] += 1; remaining -= 1; }
  return counts;
}

function bandIndex(level, overallProgress, positionInBlock) {
  // Blend how far through the whole plan we are with where we are inside a topic block.
  const base = 0.6 * overallProgress + 0.4 * positionInBlock;
  const beginnerish = ['beginner', 'newbie'].includes(level);
  const advanced = ['advanced', 'expert', 'candidate-master+'].includes(level);
  let idx = Math.round(base * 3);
  if (beginnerish) idx = Math.min(idx, 2); // don't throw hardest at a beginner
  if (advanced) idx = Math.max(idx, 1);    // skip pure fundamentals for advanced users
  return clamp(idx, 0, DIFFICULTY_BANDS.length - 1);
}

function problemsPerDay(dailyMinutes) { return Math.max(2, Math.round(dailyMinutes / 25)); }
function targetProblemsFor(allocationDays, dailyMinutes) { return Math.max(3, Math.round(allocationDays * problemsPerDay(dailyMinutes) * 0.6)); }

function tasksFor(activity, tag, difficulty, dayIndex, dailyMinutes) {
  const n = problemsPerDay(dailyMinutes);
  const mk = (k, label) => ({ id: `${tag}:${dayIndex}:${k}`, label, done: false });
  switch (activity) {
    case 'learn':
      return [
        mk(0, `Review the core ${tag} concepts and common patterns`),
        mk(1, `Work through 1–2 solved ${tag} examples using the linked resources`),
      ];
    case 'revise':
      return [
        mk(0, `Re-solve 2 ${tag} problems you previously found hard`),
        mk(1, `Write a short summary of the ${tag} patterns in your own words`),
      ];
    case 'timed':
      return [
        mk(0, `Do a ${dailyMinutes}-minute timed set of ${difficulty} ${tag} problems`),
        mk(1, `Review every mistake and note the pattern you missed`),
      ];
    case 'practice':
    default:
      return [
        mk(0, `Solve ${n} ${difficulty} ${tag} problems`),
        mk(1, `Log any problem you couldn't finish to revisit later`),
      ];
  }
}

function dayTitle(activity, tag) {
  const verb = { learn: 'Learn', practice: 'Practice', revise: 'Revise', timed: 'Timed practice' }[activity] ?? 'Practice';
  return `${verb}: ${tag}`;
}

function dayDetail(activity, tag, difficulty, reasons) {
  const why = reasons?.length ? reasons[0] : 'build confidence';
  switch (activity) {
    case 'learn': return `Build a foundation in ${tag} (currently ${why}). Focus on understanding before speed.`;
    case 'revise': return `Consolidate ${tag}: revisit the hardest cases and lock in the patterns.`;
    case 'timed': return `Simulate pressure on ${tag} with a timed set at ${difficulty} difficulty.`;
    case 'practice':
    default: return `Steady ${difficulty} reps on ${tag} to turn understanding into fluency.`;
  }
}

// Decide the day's activity, honoring learning style and the weekly timed-practice slot.
function activityFor(posInBlock, dayCount, dayIndex, style) {
  if (dayCount >= 4 && dayIndex % 7 === 6) return 'timed'; // weekly timed set
  const learnDays = style === 'theory-first' ? Math.min(2, dayCount - 1) : 1;
  if (posInBlock < learnDays) return 'learn';
  if (dayCount >= 3 && posInBlock === dayCount - 1 && style !== 'practice-first') return 'revise';
  return 'practice';
}

function targetSummaryText(goal, durationDays, dailyMinutes, topics) {
  const goalText = {
    interview: 'get interview-ready',
    competitive: 'raise your competitive rating',
    contest: 'sharpen contest performance',
    general: 'steadily improve',
  }[goal];
  if (!topics.length) {
    return `A ${durationDays}-day plan at ${dailyMinutes} min/day to ${goalText} by building volume and consistency across your strongest areas.`;
  }
  const names = topics.slice(0, 3).map((t) => t.tag).join(', ');
  return `A ${durationDays}-day plan at ${dailyMinutes} min/day to ${goalText}, prioritising your weakest areas (${names}) in a prerequisite-aware order.`;
}

function nextStepsText(goal, topics) {
  const last = topics[topics.length - 1]?.tag;
  const base = last ? `After ${last}, re-analyse your profile to confirm these areas have improved, then ` : 'Once you finish, re-analyse your profile, then ';
  const tail = {
    interview: 'move to mixed mock-interview sets and medium/hard problems under time.',
    competitive: 'ladder up one rating band and add regular rated contests.',
    contest: 'commit to a weekly contest cadence and upsolve every problem you miss.',
    general: 'increase difficulty gradually and keep a consistent weekly cadence.',
  }[goal];
  return base + tail;
}

// Main entry: deterministic report base + raw constraints -> full plan object (no AI,
// no persistence, no progress overlay).
export function buildDeterministicPlan(base, rawConstraints = {}) {
  const c = normalizeConstraints(rawConstraints);
  const platform = base.platform;
  const level = c.skillLevel ?? base.level;
  const exclude = new Set(c.excludeTags);
  const prioritize = new Set(c.prioritizeTags);
  const deprioritize = new Set(c.deprioritizeTags);
  // "More time on X" / "less time on Y": bounded weight multipliers that shift the day
  // allocation WITHOUT dropping a topic or breaking prerequisite order. Deterministic.
  const weightFor = (score, tag) => {
    let w = Math.max(1, score ?? 50);
    if (prioritize.has(tag)) w *= 1.6;
    if (deprioritize.has(tag)) w *= 0.4;
    return w;
  };

  // 1) candidate focus topics = weak areas minus excluded, prioritized-first then by rank
  const focus = (base.focusAreas ?? []).filter((f) => !exclude.has(f.tag));
  const prioritizedFocus = focus.filter((f) => prioritize.has(f.tag));
  const restFocus = focus.filter((f) => !prioritize.has(f.tag));
  let topics = [...prioritizedFocus, ...restFocus].slice(0, PLAN_LIMITS.maxTopics).map((f) => ({
    tag: f.tag,
    kind: 'focus',
    rank: f.rank,
    confidence: f.confidence,
    weaknessScore: f.weaknessScore,
    reasons: f.reasons ?? [],
    resources: f.resources ?? resourcesForTag(platform, f.tag),
    weight: weightFor(f.weaknessScore, f.tag),
  }));

  // 1b) prioritized STRENGTHS (not weak) become light maintenance topics
  const strengthTags = new Set((base.strengths ?? []).map((s) => s.tag));
  for (const tag of c.prioritizeTags) {
    if (strengthTags.has(tag) && !exclude.has(tag) && !topics.find((t) => t.tag === tag) && topics.length < PLAN_LIMITS.maxTopics) {
      topics.push({ tag, kind: 'maintenance', rank: null, confidence: null, weaknessScore: null, reasons: ['keep this strength sharp'], resources: resourcesForTag(platform, tag), weight: 20 });
    }
  }

  // 2) prerequisite-aware learning order (stable; respects incoming weakness priority)
  const sequence = orderByPrerequisites(platform, topics.map((t) => t.tag));
  const byTag = new Map(topics.map((t) => [t.tag, t]));
  const orderedTopics = sequence.map((tag) => byTag.get(tag));

  // 3) integer day allocation per topic (sums to durationDays)
  const dayCounts = allocateDays(orderedTopics.map((t) => t.weight), c.durationDays, 2);
  orderedTopics.forEach((t, i) => {
    t.allocationDays = dayCounts[i] ?? 0;
    t.allocationMinutes = t.allocationDays * c.dailyMinutes;
    t.targetProblems = targetProblemsFor(t.allocationDays, c.dailyMinutes);
  });

  // 4) build the day-by-day stream
  const days = [];
  let dayIndex = 0;
  for (const t of orderedTopics) {
    const dayCount = t.allocationDays;
    for (let pos = 0; pos < dayCount; pos++) {
      const overallProgress = c.durationDays > 1 ? dayIndex / (c.durationDays - 1) : 1;
      const posInBlock = dayCount > 1 ? pos / (dayCount - 1) : 1;
      const activity = activityFor(pos, dayCount, dayIndex, c.learningStyle);
      const difficulty = DIFFICULTY_BANDS[bandIndex(level, overallProgress, posInBlock)];
      days.push({
        dayIndex,
        week: Math.floor(dayIndex / 7) + 1,
        blockTag: t.tag,
        activity,
        difficulty,
        targetMinutes: c.dailyMinutes,
        title: dayTitle(activity, t.tag),
        detail: dayDetail(activity, t.tag, difficulty, t.reasons),
        resources: t.resources ?? [],
        tasks: tasksFor(activity, t.tag, difficulty, dayIndex, c.dailyMinutes),
      });
      dayIndex += 1;
    }
  }

  // 5) weeks grouping (for the UI)
  const weekMap = new Map();
  for (const d of days) {
    const w = weekMap.get(d.week) ?? { index: d.week, label: `Week ${d.week}`, focusTags: [], dayIndexes: [] };
    if (!w.focusTags.includes(d.blockTag)) w.focusTags.push(d.blockTag);
    w.dayIndexes.push(d.dayIndex);
    weekMap.set(d.week, w);
  }
  const weeks = [...weekMap.values()];

  // 6) milestones: one measurable goal per topic block + a final goal
  const milestones = [];
  let cursor = 0;
  for (const t of orderedTopics) {
    cursor += t.allocationDays;
    const atDay = Math.max(0, cursor - 1);
    milestones.push({
      id: `ms:${t.tag}`,
      tag: t.tag,
      atDay,
      measure: t.kind === 'maintenance' ? null : t.targetProblems,
      label: t.kind === 'maintenance'
        ? `Keep ${t.tag} sharp with light review`
        : `Solve ${t.targetProblems}+ ${t.tag} problems and be comfortable with its core patterns`,
      done: false,
    });
  }
  if (c.durationDays > 0) {
    milestones.push({ id: 'ms:final', tag: null, atDay: c.durationDays - 1, measure: null, label: 'Complete the plan and re-analyse your profile to confirm improvement', done: false });
  }

  // 7) reassessment checkpoints (~ every 2 weeks + final)
  const reassessment = [];
  for (let d = 13; d < c.durationDays - 1; d += 14) {
    reassessment.push({ atDay: d, label: 'Re-run your profile analysis to update weak areas' });
  }
  if (c.durationDays > 0) reassessment.push({ atDay: c.durationDays - 1, label: 'Final reassessment — re-analyse and plan your next cycle' });

  return {
    version: 1,
    platform,
    level,
    constraints: c,
    overview: {
      goal: c.goal,
      durationDays: c.durationDays,
      dailyMinutes: c.dailyMinutes,
      totalMinutes: c.durationDays * c.dailyMinutes,
      level,
      focusCount: orderedTopics.filter((t) => t.kind === 'focus').length,
      targetSummary: targetSummaryText(c.goal, c.durationDays, c.dailyMinutes, orderedTopics),
    },
    priorities: orderedTopics.map((t) => ({
      tag: t.tag,
      kind: t.kind,
      rank: t.rank,
      confidence: t.confidence,
      weaknessScore: t.weaknessScore,
      reasons: t.reasons,
      allocationDays: t.allocationDays,
      allocationMinutes: t.allocationMinutes,
      targetProblems: t.kind === 'maintenance' ? null : t.targetProblems,
      resources: t.resources,
      why: whyText(t),
    })),
    sequence,
    weeks,
    days,
    milestones,
    reassessment,
    nextSteps: nextStepsText(c.goal, orderedTopics),
  };
}

function whyText(t) {
  if (t.kind === 'maintenance') return `${t.tag} is already a strength — a little upkeep keeps it reliable while you work on weaker areas.`;
  const why = t.reasons?.length ? t.reasons.join('; ') : 'it sits below your typical confidence level';
  return `${t.tag} is a priority because ${why}. Allotted ${t.allocationDays} day(s) to move it from shaky to solid.`;
}

export default buildDeterministicPlan;

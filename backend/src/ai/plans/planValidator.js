// Plan enrichment guardrail (Feature 1 — grounding, backend-enforced).
// WHY: the AI may REWRITE the plan's prose (overview summary, per-topic "why", next
// steps) to be warmer and more specific, but it must not smuggle in facts. This validator
// rejects enrichment that (a) keys a per-topic note on a tag not in the plan, (b) contains
// a URL (all links are curated), or (c) states a number not grounded in the plan's own
// figures (durations, allocations, targets, confidence...). On any violation the service
// discards the enrichment and keeps the deterministic prose. Same contract as grounding.js.

const NUMBER_RE = /\d+(?:\.\d+)?/g;
const URL_RE = /(https?:\/\/|www\.)/i;

function allowedNumbers(plan) {
  const set = new Set();
  const add = (v) => {
    if (v == null || Number.isNaN(Number(v))) return;
    set.add(Math.round(Number(v)));
  };
  const o = plan.overview ?? {};
  [o.durationDays, o.dailyMinutes, o.totalMinutes, o.focusCount, o.level].forEach(add);
  for (const p of plan.priorities ?? []) {
    [p.allocationDays, p.allocationMinutes, p.targetProblems, p.confidence, p.weaknessScore, p.rank].forEach(add);
  }
  (plan.milestones ?? []).forEach((m) => add(m.measure));
  return set;
}

export function validatePlanProse(ai, plan, { ordinalBound = 10, tolerance = 1 } = {}) {
  const knownTags = new Set((plan.priorities ?? []).map((p) => p.tag));
  const allowed = allowedNumbers(plan);

  const proseStrings = [];
  if (typeof ai.summary === 'string') proseStrings.push(ai.summary);
  if (typeof ai.nextSteps === 'string') proseStrings.push(ai.nextSteps);
  if (ai.perTopic && typeof ai.perTopic === 'object') {
    for (const [tag, text] of Object.entries(ai.perTopic)) {
      if (!knownTags.has(tag)) return { valid: false, reason: `ungrounded_tag:${tag}` };
      if (typeof text === 'string') proseStrings.push(text);
    }
  }

  for (const s of proseStrings) {
    if (URL_RE.test(s)) return { valid: false, reason: 'contains_url' };
    const nums = s.match(NUMBER_RE) ?? [];
    for (const raw of nums) {
      const n = Number(raw);
      if (Math.round(n) <= ordinalBound) continue; // small ordinals / counts
      let ok = false;
      for (const a of allowed) { if (Math.abs(a - n) <= tolerance) { ok = true; break; } }
      if (!ok) return { valid: false, reason: `ungrounded_number:${raw}` };
    }
  }
  return { valid: true };
}

export default validatePlanProse;

// Grounding guardrail (Phase 6 §grounding).
// WHY: the AI is allowed to NARRATE but never to introduce facts. This validator
// rejects any AI prose that: (a) references a tag not in the evidence pack, (b) contains
// a URL (all links are curated, attached by us), or (c) contains a number that isn't
// grounded in the evidence pack (within rounding tolerance). On any violation the
// service discards the AI output and returns the deterministic report instead.

// Collect every number the AI is ALLOWED to mention, in both raw and percent forms.
function allowedNumbers(base) {
  const set = new Set();
  const add = (v) => {
    if (v == null || Number.isNaN(v)) return;
    const n = Number(v);
    set.add(Math.round(n));
    set.add(Math.round(n * 100)); // percent form of a 0..1 ratio
  };

  if (base.headlineContext?.currentRating != null) add(base.headlineContext.currentRating);
  const totals = base.headlineContext?.totals;
  if (totals) for (const v of Object.values(totals)) add(v);

  for (const f of base.focusAreas ?? []) {
    add(f.confidence);
    add(f.weaknessScore);
    add(f.rank);
    const m = f.metrics ?? {};
    for (const [k, v] of Object.entries(m)) {
      if (typeof v === 'number') add(v);
      else if (v && typeof v === 'object') for (const vv of Object.values(v)) add(vv); // e.g. emh
    }
  }
  return set;
}

const NUMBER_RE = /\d+(?:\.\d+)?/g;
const URL_RE = /(https?:\/\/|www\.)/i;

export function validateAiProse(ai, base, { ordinalBound = 10, tolerance = 1 } = {}) {
  const knownTags = new Set([
    ...(base.focusAreas ?? []).map((f) => f.tag),
    ...(base.strengths ?? []).map((s) => s.tag),
  ]);
  const allowed = allowedNumbers(base);

  const proseStrings = [];
  if (typeof ai.summary === 'string') proseStrings.push(ai.summary);
  if (typeof ai.headline === 'string') proseStrings.push(ai.headline);
  if (Array.isArray(ai.actionPlan)) proseStrings.push(...ai.actionPlan.filter((s) => typeof s === 'string'));
  if (ai.perFocus && typeof ai.perFocus === 'object') proseStrings.push(...Object.values(ai.perFocus).filter((s) => typeof s === 'string'));

  // 1) tag references must be known
  if (Array.isArray(ai.focusTags)) {
    for (const tag of ai.focusTags) {
      if (!knownTags.has(tag)) return { valid: false, reason: `ungrounded_tag:${tag}` };
    }
  }
  if (ai.perFocus) {
    for (const tag of Object.keys(ai.perFocus)) {
      if (!knownTags.has(tag)) return { valid: false, reason: `ungrounded_tag:${tag}` };
    }
  }

  for (const s of proseStrings) {
    // 2) no URLs from the model
    if (URL_RE.test(s)) return { valid: false, reason: 'contains_url' };

    // 3) every number must be grounded (or a small ordinal like "Step 3")
    const nums = s.match(NUMBER_RE) ?? [];
    for (const raw of nums) {
      const n = Number(raw);
      const rounded = Math.round(n);
      if (rounded <= ordinalBound) continue; // ordinals / small counts
      let ok = false;
      for (const a of allowed) {
        if (Math.abs(a - n) <= tolerance) { ok = true; break; }
      }
      if (!ok) return { valid: false, reason: `ungrounded_number:${raw}` };
    }
  }

  return { valid: true };
}

export default validateAiProse;

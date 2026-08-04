// Deterministic report builder (Phase 6).
// WHY this is the backbone, not just a fallback: it computes the ENTIRE factual report
// — focus areas, metrics, human-readable reasons, and curated resources — with zero AI.
// The AI layer (when enabled) only REPLACES the prose strings (headline/summary/action
// plan/per-focus explanation); every number and URL stays from here. So "AI narrates,
// engine computes" is structural, and the deterministic report is always a valid answer.

import { resourcesForItems } from './resources.js';

// Human-readable reason text for each detector code (platform-tagged where needed).
const REASONS = {
  // LeetCode
  D1: 'under-practiced relative to your other topics',
  D2: 'low acceptance rate despite several attempts',
  D3: 'looks abandoned — started but not revisited recently',
  D4: 'not practiced in a long time',
  D5: 'needing many attempts per problem',
  D5star: 'many attempts per problem even after substantial practice',
  D6: 'inconsistent practice cadence',
  D7: 'stuck on easier problems — little medium/hard progress',
  // Codeforces
  CD2: 'low accuracy despite several attempts',
  CD3: 'stale and lightly practiced',
  CD4: 'not attempted in a long time',
  CD5star: 'repeated failures despite substantial practice',
  CD6: 'inconsistent practice cadence',
  CD7: 'difficulty-stalled — max solved rating sits well below your current rating',
};

function reasonsFor(detectors = []) {
  return detectors.map((d) => REASONS[d]).filter(Boolean);
}

// Build the factual base report from an evidence pack. Platform-agnostic shape.
export function buildBaseReport(evidencePack) {
  const platform = evidencePack.platform;
  const resources = resourcesForItems(platform, evidencePack.weakItems ?? []);

  const focusAreas = (evidencePack.weakItems ?? []).map((w) => ({
    tag: w.tag,
    rank: w.weaknessRank,
    confidence: w.confidence,
    weaknessScore: w.weaknessScore,
    metrics: w.metrics,
    reasons: reasonsFor(w.detectors),
    resources: resources[w.tag] ?? [],
  }));

  return {
    platform,
    level: evidencePack.level,
    headlineContext: platform === 'codeforces'
      ? { currentRating: evidencePack.currentRating, zones: evidencePack.zones }
      : { totals: evidencePack.totals },
    strengths: (evidencePack.strongItems ?? []).map((tag) => ({ tag })),
    focusAreas,
  };
}

// Templated prose (used when AI is off or as the grounded fallback).
export function deterministicProse(base) {
  const top = base.focusAreas[0];
  const focusList = base.focusAreas.slice(0, 3).map((f) => f.tag).join(', ');

  const headline = base.focusAreas.length
    ? `Your biggest opportunity right now is ${top.tag}. Prioritise ${focusList}.`
    : `No clear weak areas detected — keep building volume and consistency.`;

  const summary = base.strengths.length
    ? `You're strong in ${base.strengths.map((s) => s.tag).slice(0, 3).join(', ')}. `
      + (base.focusAreas.length ? `Focus next on ${focusList}.` : 'Push into harder problems to grow.')
    : (base.focusAreas.length ? `Start by shoring up ${focusList}.` : 'Keep practising consistently.');

  const perFocus = {};
  for (const f of base.focusAreas) {
    const why = f.reasons.length ? f.reasons.join('; ') : 'below your typical confidence level';
    perFocus[f.tag] = `${f.tag}: ${why}. Work through the linked resources and aim for steady reps.`;
  }

  const actionPlan = base.focusAreas.slice(0, 3).map((f, i) =>
    `Step ${i + 1}: dedicate focused practice to ${f.tag} (${f.reasons[0] ?? 'build confidence'}).`,
  );
  if (!actionPlan.length) actionPlan.push('Step 1: increase problem volume and keep a consistent weekly cadence.');

  return { headline, summary, perFocus, actionPlan };
}

// Assemble a full deterministic report (source + reason for observability).
export function buildDeterministicReport(evidencePack, reason = 'ai_disabled') {
  const base = buildBaseReport(evidencePack);
  const prose = deterministicProse(base);
  return {
    source: 'deterministic',
    reason,
    platform: base.platform,
    level: base.level,
    headline: prose.headline,
    summary: prose.summary,
    strengths: base.strengths,
    focusAreas: base.focusAreas.map((f) => ({ ...f, explanation: prose.perFocus[f.tag] })),
    actionPlan: prose.actionPlan,
  };
}

export { REASONS };

// Chat response guardrail (Feature 2 — Phase 4 safeguard, backend-enforced).
// WHY: even with a grounded prompt, an LLM might (a) invent numbers/links or (b)
// CONTRADICT the deterministic classification — e.g. call a weak topic the user's
// strength. This module detects both. The service rejects a failing answer and falls
// back to a deterministic, report-grounded reply, so a contradiction can NEVER be
// returned to the user as a factual finding — exactly the requirement in Phase 4.

import { allowedNumbers } from './contextBuilder.js';

const URL_RE = /(https?:\/\/|www\.)/i;
const NUMBER_RE = /\d+(?:\.\d+)?/g;
const STRONG_WORDS = /(your )?(strong(est)?|a strength|strengths?|best (topic|area|skill)|mastered|excellent at|solid at)/;
const WEAK_WORDS = /(weak(est)?|a weakness|struggle(s|d)? with|poor at|bad at|needs? work|needs? improvement)/;

function sentences(text) {
  return String(text).split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
}

// (b) classification contradictions. A sentence that calls a KNOWN-WEAK tag a strength,
// or a KNOWN-STRONG tag a weakness, is a contradiction. Conservative: both the tag and
// the opposing qualifier must appear in the SAME sentence.
export function contradictionIssue(text, ctx) {
  const weakTags = new Set(ctx.weak.map((w) => w.tag.toLowerCase()));
  const strongTags = new Set(ctx.strong.map((t) => t.toLowerCase()));
  for (const s of sentences(text.toLowerCase())) {
    const mentionsWeak = [...weakTags].some((t) => s.includes(t));
    const mentionsStrong = [...strongTags].some((t) => s.includes(t));
    // "not a strength" / "isn't your strongest" are fine — only flag an affirmative claim.
    const negated = /\bnot\b|\bisn't\b|\baren't\b|\bno longer\b/.test(s);
    if (mentionsWeak && STRONG_WORDS.test(s) && !negated) return 'contradiction:weak_called_strong';
    if (mentionsStrong && WEAK_WORDS.test(s) && !negated) return 'contradiction:strong_called_weak';
  }
  return null;
}

// (a) fabricated facts: URLs or numbers not grounded in the context.
export function groundingIssue(text, ctx, { ordinalBound = 10, tolerance = 1 } = {}) {
  if (URL_RE.test(text)) return 'contains_url';
  const allowed = allowedNumbers(ctx);
  for (const raw of text.match(NUMBER_RE) ?? []) {
    const n = Number(raw);
    if (Math.round(n) <= ordinalBound) continue;
    let ok = false;
    for (const a of allowed) { if (Math.abs(a - n) <= tolerance) { ok = true; break; } }
    if (!ok) return `ungrounded_number:${raw}`;
  }
  return null;
}

// Combined gate used by the service. Returns { valid, reason }.
export function validateChatAnswer(text, ctx) {
  if (typeof text !== 'string' || !text.trim()) return { valid: false, reason: 'empty' };
  const c = contradictionIssue(text, ctx);
  if (c) return { valid: false, reason: c };
  const g = groundingIssue(text, ctx);
  if (g) return { valid: false, reason: g };
  return { valid: true };
}

export default validateChatAnswer;

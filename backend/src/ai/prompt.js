// Prompt builder (Phase 6). Constrains the model to narration only.
// WHY the strict instructions + compact evidence: we hand the model the tags, reasons,
// and metrics we already computed and ask ONLY for prose that reuses them. It must not
// invent numbers, tags, or links. The grounding validator enforces this after the fact;
// the prompt just makes compliance likely.

export function buildMessages(base) {
  const system = [
    'You are a competitive-programming coach.',
    'You will be given a factual analysis of one platform profile: the user\'s level, their weak focus areas (with tags, reasons, and metrics already computed), and their strengths.',
    'Write encouraging, specific coaching PROSE only. Strict rules:',
    '- Use ONLY the tags provided. Never introduce a topic/tag that is not listed.',
    '- Do NOT state any numeric statistic. Refer to metrics qualitatively (e.g. "low accuracy", "practiced long ago"). The app renders the exact numbers separately.',
    '- Do NOT include any URLs or resource links. The app attaches curated links separately.',
    '- Be concise and actionable.',
    'Respond with ONLY a JSON object, no markdown, of shape:',
    '{"summary": string, "perFocus": { "<tag>": string }, "actionPlan": [string, string, string] }',
    'Include a perFocus entry for each focus-area tag provided.',
  ].join('\n');

  const evidence = {
    level: base.level,
    strengths: base.strengths.map((s) => s.tag),
    focusAreas: base.focusAreas.map((f) => ({ tag: f.tag, rank: f.rank, reasons: f.reasons })),
  };

  const user = `Profile analysis (platform: ${base.platform}):\n${JSON.stringify(evidence, null, 2)}\n\nReturn the JSON now.`;
  return { system, user };
}

export default buildMessages;

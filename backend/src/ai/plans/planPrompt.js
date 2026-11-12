// Plan enrichment prompt (Feature 1). Constrains the model to NARRATION of a plan whose
// structure is already fixed. We hand it the deterministic skeleton (topics, reasons,
// allocations, goal) and ask only for warmer prose. It must not add topics, reorder,
// change allocations, invent numbers, or emit links — the plan validator enforces this.

export function buildPlanMessages(plan) {
  const system = [
    'You are a competitive-programming coach refining the wording of a study plan.',
    'The plan STRUCTURE is already decided (topics, order, day counts, targets). You may ONLY rewrite prose to be encouraging, specific, and clear.',
    'Strict rules:',
    '- Use ONLY the topic tags provided. Never introduce a new topic/tag.',
    '- Do NOT change the order, the number of days, or any target. Do NOT state any numeric statistic that is not already in the plan.',
    '- Do NOT include any URLs. The app attaches curated links separately.',
    '- Keep each field concise (1–3 sentences).',
    'Respond with ONLY a JSON object, no markdown, of shape:',
    '{"summary": string, "perTopic": { "<tag>": string }, "nextSteps": string}',
    'Include a perTopic entry for each topic tag provided.',
  ].join('\n');

  const skeleton = {
    goal: plan.overview.goal,
    durationDays: plan.overview.durationDays,
    dailyMinutes: plan.overview.dailyMinutes,
    level: plan.level,
    learningStyle: plan.constraints.learningStyle,
    language: plan.constraints.language,
    topics: plan.priorities.map((p) => ({ tag: p.tag, kind: p.kind, reasons: p.reasons, allocationDays: p.allocationDays })),
    sequence: plan.sequence,
  };

  const user = `Plan skeleton (platform: ${plan.platform}):\n${JSON.stringify(skeleton, null, 2)}\n\nReturn the JSON now.`;
  return { system, user };
}

export default buildPlanMessages;

// Turns a deterministic-fallback reason into an honest, plain sentence for the reader.
const MAP = {
  ai_disabled: 'AI coaching isn’t enabled here — this report is generated from your stats.',
  rate_limited: 'You’ve reached today’s AI limit — showing a generated report for now.',
  budget_exceeded: 'The monthly AI budget is used up — showing a generated report.',
  ai_error: 'AI is temporarily unavailable — showing a generated report from your stats.',
  ai_unparseable: 'The AI response couldn’t be read — showing a generated report.',
};
export function reasonText(reason) {
  if (!reason) return null;
  if (reason.startsWith('grounding_failed')) {
    return 'The AI response didn’t pass our accuracy check, so this report is generated only from your real numbers.';
  }
  return MAP[reason] ?? 'This report is generated from your stats.';
}

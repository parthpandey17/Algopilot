// AI configuration (Phase 6). Env-overridable, with safe defaults.
// WHY a separate module (like scoring.js): keeps AI tunables out of the algorithm code
// and lets the service degrade gracefully when no key is present (enabled=false ->
// deterministic reports everywhere, still HTTP 200).

function num(name, fallback) {
  const v = process.env[name];
  return v === undefined ? fallback : Number(v);
}

export const aiConfig = {
  // AI is ON only when a key exists AND it isn't explicitly disabled.
  enabled: Boolean(process.env.OPENAI_API_KEY) && process.env.AI_ENABLED !== 'false',
  apiKey: process.env.OPENAI_API_KEY || null,
  model: process.env.AI_MODEL || 'gpt-4o-mini',
  maxTokens: num('AI_MAX_TOKENS', 700),
  // Per-feature output budgets (plans need more room for prose; chat stays short).
  planMaxTokens: num('AI_PLAN_MAX_TOKENS', 900),
  chatMaxTokens: num('AI_CHAT_MAX_TOKENS', 500),
  temperature: num('AI_TEMPERATURE', 0.4),
  // Failover to a secondary provider is OFF by default in v1 (Phase 6 decision).
  failoverEnabled: process.env.AI_FAILOVER === 'true',
  // Cost controls.
  monthlyTokenBudgetPerUser: num('AI_MONTHLY_TOKEN_BUDGET', 200_000),
  dailyRequestLimit: num('AI_DAILY_REQUEST_LIMIT', 20),
  // Cached AI reports live this long (matches ai_reports TTL).
  reportTtlHours: num('AI_REPORT_TTL_HOURS', 24),
};

export default aiConfig;

// AiService — orchestrates evidence -> (cache | AI | deterministic) -> grounded report.
// DI (registry, repo, provider, rate limiter, config, clock) makes the whole flow
// testable with fakes: no network, no DB, no real key.
//
// Guarantees (Phase 6):
//   * Every number and URL in the returned report comes from the deterministic engine.
//   * AI output is used ONLY if it passes the grounding guardrail; otherwise we fall
//     back to the deterministic report — always HTTP 200, with a `reason`.
//   * Reports are cached by analyticsFingerprint: AI regenerates on meaningful change.

import { NotFoundError } from '../shared/errors/AppError.js';
import { buildBaseReport, buildDeterministicReport, deterministicProse } from './deterministic.js';
import { buildMessages } from './prompt.js';
import { validateAiProse } from './grounding.js';

function parseJsonLoose(text) {
  const cleaned = String(text).replace(/```json/gi, '').replace(/```/g, '').trim();
  return JSON.parse(cleaned);
}

export class AiService {
  constructor({ registry, aiRepo, provider, rateLimiter, cfg, clock = () => new Date() }) {
    this.registry = registry;
    this.aiRepo = aiRepo;
    this.provider = provider;
    this.rateLimiter = rateLimiter;
    this.cfg = cfg;
    this.clock = clock;
  }

  _month() { return this.clock().toISOString().slice(0, 7); }

  async generateReport(userId, platform, { force = false } = {}) {
    const adapter = this.registry.getPlatform(platform);
    if (!adapter) throw new NotFoundError(`Platform "${platform}" is not available`);

    const analytics = await adapter.readAnalytics(userId);
    if (!analytics) throw new NotFoundError(`No ${platform} analytics yet — connect and sync first`);
    const fingerprint = analytics.analyticsFingerprint;

    // 1) fingerprint cache
    if (!force) {
      const cached = await this.aiRepo.findReport(userId, platform, fingerprint);
      if (cached) return cached;
    }

    const evidencePack = adapter.buildEvidencePack(analytics);
    const base = buildBaseReport(evidencePack);

    const report = await this._produce(userId, platform, base, evidencePack, fingerprint);
    await this.aiRepo.saveReport(userId, platform, fingerprint, report.source, report.model ?? null, report);
    return report;
  }

  async _produce(userId, platform, base, evidencePack, fingerprint) {
    // Reasons to skip AI entirely -> deterministic (HTTP 200).
    if (!this.cfg.enabled) return this._det(evidencePack, fingerprint, 'ai_disabled');
    if (!this.rateLimiter.allow(userId)) return this._det(evidencePack, fingerprint, 'rate_limited');

    const month = this._month();
    const used = await this.aiRepo.getMonthlyTokens(userId, month);
    if (used >= this.cfg.monthlyTokenBudgetPerUser) return this._det(evidencePack, fingerprint, 'budget_exceeded');

    try {
      const { system, user } = buildMessages(base);
      this.rateLimiter.record(userId);
      const { text, usage } = await this.provider.generate({
        system, user, maxTokens: this.cfg.maxTokens, temperature: this.cfg.temperature,
      });
      await this.aiRepo.recordUsage(userId, month, usage?.promptTokens ?? 0, usage?.completionTokens ?? 0);

      let ai;
      try { ai = parseJsonLoose(text); }
      catch { return this._det(evidencePack, fingerprint, 'ai_unparseable'); }

      const check = validateAiProse(ai, base);
      if (!check.valid) return this._det(evidencePack, fingerprint, `grounding_failed:${check.reason}`);

      return this._assembleAi(base, ai, fingerprint);
    } catch {
      // Outage, provider rate-limit, timeout -> graceful deterministic fallback.
      return this._det(evidencePack, fingerprint, 'ai_error');
    }
  }

  _det(evidencePack, fingerprint, reason) {
    return { ...buildDeterministicReport(evidencePack, reason), analyticsFingerprint: fingerprint, model: null };
  }

  // Overlay validated AI prose onto the deterministic base (numbers + resources stay).
  _assembleAi(base, ai, fingerprint) {
    const dp = deterministicProse(base);
    return {
      source: 'ai',
      reason: null,
      model: this.cfg.model,
      platform: base.platform,
      level: base.level,
      headline: dp.headline, // grounded template, never from the model
      summary: typeof ai.summary === 'string' ? ai.summary : dp.summary,
      strengths: base.strengths,
      focusAreas: base.focusAreas.map((f) => ({
        ...f,
        explanation: ai.perFocus?.[f.tag] ?? dp.perFocus[f.tag],
      })),
      actionPlan: Array.isArray(ai.actionPlan) && ai.actionPlan.length ? ai.actionPlan : dp.actionPlan,
      analyticsFingerprint: fingerprint,
    };
  }
}
export default AiService;

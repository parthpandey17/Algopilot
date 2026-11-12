// ChatService — the personalized mentor (Feature 2).
// Design (Phase 4 critical requirement):
//   1. Load the AUTHORITATIVE deterministic context (same base report as coaching+plans).
//   2. Classify the message. FACTUAL questions (weak/strong topics, why, first, improving,
//      next problems) are answered DIRECTLY from that context — no LLM — so they can never
//      contradict the engine.
//   3. Plan requests delegate to PlanService (itself grounded).
//   4. Open-ended / explanatory turns use the LLM with grounded context, and EVERY LLM
//      answer is validated (no fabricated numbers/links, no classification contradiction).
//      A failing answer is discarded and a deterministic reply is returned instead.
//   5. User text is untrusted: the prompt refuses re-labeling instructions and the
//      validator is the backend enforcement regardless of what the message says.

import { NotFoundError } from '../../shared/errors/AppError.js';
import { loadBase } from '../support/loader.js';
import { buildChatContext } from './contextBuilder.js';
import { classify, planConstraintsFromParams, parsePlanPatch, INTENT } from './intent.js';
import { buildChatMessages } from './chatPrompt.js';
import { validateChatAnswer, groundingIssue } from './chatValidator.js';

export class ChatService {
  constructor({ registry, chatRepo, planService, provider, rateLimiter, aiRepo, cfg, clock = () => new Date() }) {
    this.registry = registry;
    this.chatRepo = chatRepo;
    this.planService = planService;
    this.provider = provider;
    this.rateLimiter = rateLimiter;
    this.aiRepo = aiRepo;
    this.cfg = cfg;
    this.clock = clock;
  }

  _month() { return this.clock().toISOString().slice(0, 7); }

  async getConversation(userId, platform) {
    const doc = await this.chatRepo.get(userId, platform);
    return { messages: doc?.messages ?? [] };
  }

  async clearConversation(userId, platform) { await this.chatRepo.clear(userId, platform); }

  async ask(userId, platform, message) {
    const text = String(message || '').trim();
    if (!text) return { intent: INTENT.GENERAL, reply: 'Ask me anything about your profile or preparation.', source: 'deterministic' };

    // 1) authoritative context (null if no profile analyzed yet)
    let ctx = null;
    try {
      const { adapter, base, analytics } = await loadBase(this.registry, userId, platform);
      const plan = await this.planService.getPlan(userId, platform).catch(() => null);
      const snapshots = (await adapter.readSnapshots(userId).catch(() => [])) ?? [];
      ctx = buildChatContext({ base, analytics, plan, snapshots });
    } catch (err) {
      if (!(err instanceof NotFoundError)) throw err;
    }

    const knownTags = ctx?.knownTags ?? [];
    const { intent, params } = classify(text, knownTags);
    const history = (await this.chatRepo.get(userId, platform))?.messages ?? [];

    const result = await this._route({ userId, platform, text, intent, params, ctx, history });

    await this.chatRepo.append(userId, platform, [
      { role: 'user', content: text, intent, source: null, createdAt: new Date() },
      { role: 'assistant', content: result.reply, intent, source: result.source, createdAt: new Date() },
    ]);
    return { intent, ...result };
  }

  async _route({ userId, platform, text, intent, params, ctx, history }) {
    const det = (reply, extra = {}) => ({ reply, source: 'deterministic', ...extra });

    switch (intent) {
      case INTENT.WEAK_TOPICS:
        return ctx ? det(weakAnswer(ctx)) : det(NO_PROFILE);
      case INTENT.STRONG_TOPICS:
        return ctx ? det(strongAnswer(ctx)) : det(NO_PROFILE);
      case INTENT.STUDY_FIRST:
        return ctx ? det(studyFirstAnswer(ctx)) : det(NO_PROFILE);
      case INTENT.IMPROVEMENT:
        return ctx ? det(improvementAnswer(ctx)) : det(NO_PROFILE);
      case INTENT.NEXT_PROBLEMS: {
        if (!ctx) return det(NO_PROFILE);
        const { reply, resources } = nextProblemsAnswer(ctx);
        return det(reply, { resources });
      }
      case INTENT.CREATE_PLAN: {
        if (!ctx) return det(NEED_PROFILE_FOR_PLAN);
        const plan = await this.planService.generate(userId, platform, planConstraintsFromParams(params));
        return { reply: planCreatedMsg(plan), source: plan.source === 'ai' ? 'ai' : 'deterministic', planPreview: plan };
      }
      case INTENT.CUSTOMIZE_PLAN: {
        if (!ctx) return det(NEED_PROFILE_FOR_PLAN);
        const existingDuration = ctx.plan?.overview?.durationDays ?? null;
        const patch = parsePlanPatch(text, ctx.knownTags, existingDuration);
        const plan = ctx.hasPlan
          ? await this.planService.customize(userId, platform, patch)
          : await this.planService.generate(userId, platform, patch);
        return { reply: planUpdatedMsg(plan, ctx.hasPlan), source: plan.source === 'ai' ? 'ai' : 'deterministic', planPreview: plan };
      }
      case INTENT.WHY_WEAK: {
        const tag = params.tags?.[0] ?? ctx?.weak?.[0]?.tag ?? null;
        const fallback = ctx ? whyAnswer(ctx, tag) : NO_PROFILE;
        return this._llmOrFallback(userId, ctx, history, text, fallback);
      }
      case INTENT.GENERAL:
      default:
        return this._llmOrFallback(userId, ctx, history, text, ctx ? generalFallback(ctx) : NO_PROFILE_GENERAL);
    }
  }

  // LLM turn with the same cost guards as the report/plan paths, plus mandatory
  // validation. Returns the model answer only if it passes; otherwise the deterministic
  // fallback (which is report-grounded and therefore always safe).
  async _llmOrFallback(userId, ctx, history, userMessage, fallbackText) {
    if (!this.cfg.enabled || !this.provider) return { reply: fallbackText, source: 'deterministic', reason: 'ai_disabled' };
    if (!this.rateLimiter.allow(userId)) return { reply: fallbackText, source: 'deterministic', reason: 'rate_limited' };

    const month = this._month();
    const used = await this.aiRepo.getMonthlyTokens(userId, month);
    if (used >= this.cfg.monthlyTokenBudgetPerUser) return { reply: fallbackText, source: 'deterministic', reason: 'budget_exceeded' };

    try {
      const { system, user } = buildChatMessages(ctx, history, userMessage);
      this.rateLimiter.record(userId);
      const { text, usage } = await this.provider.generate({
        system, user, maxTokens: this.cfg.chatMaxTokens ?? this.cfg.maxTokens, temperature: this.cfg.temperature,
      });
      await this.aiRepo.recordUsage(userId, month, usage?.promptTokens ?? 0, usage?.completionTokens ?? 0);

      const answer = String(text || '').trim();
      // With a profile: full validation (contradiction + grounding). Without: URL check only.
      const check = ctx ? validateChatAnswer(answer, ctx) : (groundingIssue(answer, { weak: [], metricsByTag: {}, plan: null }) ? { valid: false, reason: 'contains_url' } : { valid: Boolean(answer), reason: 'empty' });
      if (!check.valid) return { reply: fallbackText, source: 'deterministic', reason: `grounding_failed:${check.reason}` };

      return { reply: answer, source: 'ai', reason: null, model: this.cfg.model };
    } catch {
      return { reply: fallbackText, source: 'deterministic', reason: 'ai_error' };
    }
  }
}

// ---- deterministic answer builders (facts straight from the grounded context) ----

const NO_PROFILE = "You haven't analyzed a profile yet, so I can't give personalized answers. Connect a handle and sync it, then I can tailor everything to your real stats. In the meantime I'm happy to answer general questions.";
const NO_PROFILE_GENERAL = "Happy to help with general competitive-programming questions. Note: for anything about YOUR weak topics, rating, or a personalized plan, analyze a profile first so I can ground my answers in your real stats.";
const NEED_PROFILE_FOR_PLAN = 'I build plans from your analyzed profile. Connect and sync a handle first, then ask me to create a plan.';

function weakAnswer(ctx) {
  if (!ctx.weak.length) return "Your latest analysis doesn't flag any clear weak areas — nice work. Keep building volume and push into harder problems.";
  const lines = ctx.weak.slice(0, 5).map((w, i) => `${i + 1}. ${w.tag} (confidence ${w.confidence})`);
  return `Based on your latest analysis, your weakest topics are:\n${lines.join('\n')}\n\nThese come straight from the analytics engine — I don't re-rank or guess them.`;
}

function strongAnswer(ctx) {
  if (!ctx.strong.length) return "No standout strengths are flagged yet — that's normal early on. Consistency will build them, and I'll surface them as your numbers grow.";
  return `You're strongest in: ${ctx.strong.join(', ')}. Keep these warm with occasional review while you work on weaker areas.`;
}

function studyFirstAnswer(ctx) {
  const first = ctx.plan?.sequence?.[0] ?? ctx.weak[0]?.tag ?? null;
  if (!first) return "Nothing is flagged as weak right now, so there's no single thing to start with — keep increasing volume and difficulty.";
  if (ctx.plan?.sequence?.length) return `Start with ${first}. Your plan is prerequisite-ordered, so it's sequenced to come first and everything after it builds on it.`;
  const w = ctx.weak.find((x) => x.tag === first);
  return `Start with ${first} — it's your #${w?.rank ?? 1} ranked weak area. Generate a plan and I'll sequence it with any prerequisites first.`;
}

function improvementAnswer(ctx) {
  const imp = ctx.improvement;
  if (!imp) return 'I can compare progress once there are at least two analyses saved over time. Re-sync your profile after a few days of practice and ask again.';
  const improved = imp.improved.map((x) => x.tag);
  const regressed = imp.regressed.map((x) => x.tag);
  const parts = [];
  if (improved.length) parts.push(`Improved since your previous analysis: ${improved.join(', ')}.`);
  if (regressed.length) parts.push(`Slipped a little: ${regressed.join(', ')}.`);
  if (!parts.length) parts.push('Your weak areas are holding roughly steady — no big moves since the previous analysis.');
  return parts.join(' ');
}

function whyAnswer(ctx, tag) {
  let w = tag ? ctx.weak.find((x) => x.tag === tag) : ctx.weak[0];
  if (!w && tag) {
    return `Your analysis doesn't currently flag ${tag} as weak. Your flagged weak areas are: ${ctx.weak.map((x) => x.tag).join(', ') || 'none'}.`;
  }
  if (!w) return "Nothing is flagged as weak in your latest analysis right now.";
  const reasons = w.reasons?.length ? w.reasons.join('; ') : 'it sits below your typical confidence level';
  return `${w.tag} is flagged because ${reasons}. Its confidence score is ${w.confidence}, which is why it ranks #${w.rank} among your weak areas. That classification comes from the analytics engine, not a guess.`;
}

function nextProblemsAnswer(ctx) {
  const top = ctx.weak.slice(0, 3);
  if (!top.length) return { reply: 'No weak areas are flagged, so just keep laddering difficulty on your current topics.', resources: [] };
  const resources = [];
  for (const w of top) for (const r of ctx.resourcesByTag[w.tag] ?? []) resources.push({ tag: w.tag, ...r });
  const lines = top.map((w, i) => `${i + 1}. ${w.tag} — start at fundamentals and ladder up`);
  return {
    reply: `Here's where to spend your next practice sessions, weakest-first:\n${lines.join('\n')}\n\nI point you to curated resources for each (below) rather than inventing specific problem IDs, so every link is real.`,
    resources,
  };
}

function generalFallback(ctx) {
  const weak = ctx.weak.slice(0, 2).map((w) => w.tag).join(' and ');
  return weak
    ? `A good default: spend most of your time on your flagged weak areas (${weak}), practise a little every day, and always upsolve problems you couldn't finish. Ask me to create a plan and I'll turn this into a concrete schedule.`
    : 'A good default: practise consistently, increase difficulty gradually, and upsolve every problem you miss. Ask me to create a plan for a concrete schedule.';
}

function planCreatedMsg(plan) {
  const tags = plan.priorities.slice(0, 3).map((p) => p.tag).join(', ');
  return `Done — I built a ${plan.overview.durationDays}-day plan at ${plan.overview.dailyMinutes} min/day${tags ? `, prioritising ${tags}` : ''}. Open the Plan tab for the full schedule, or tell me what to tweak (e.g. "more time on ${plan.priorities[0]?.tag ?? 'DP'}").`;
}

function planUpdatedMsg(plan, existed) {
  const tags = plan.priorities.slice(0, 3).map((p) => p.tag).join(', ');
  return `${existed ? 'Updated your plan' : "Created a plan"} — now ${plan.overview.durationDays} days at ${plan.overview.dailyMinutes} min/day${tags ? `, focused on ${tags}` : ''}. Your progress is preserved. Check the Plan tab to see the changes.`;
}

export default ChatService;

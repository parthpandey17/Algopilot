// PlanService — orchestrates preparation plans (Feature 1).
// Flow mirrors AiService on purpose:
//   analytics -> deterministic plan (authoritative skeleton) -> optional AI prose
//   enrichment (guarded + validated) -> persist (one per user+platform) -> overlay
//   progress -> return. Every topic, order, allocation and target is deterministic;
//   the AI can only reword. Cost guards (enabled / rate limit / monthly token budget)
//   and graceful fallback to deterministic prose are identical to the report path.

import { loadBase, handleOf } from '../support/loader.js';
import { buildDeterministicPlan, normalizeConstraints } from './planBuilder.js';
import { buildPlanMessages } from './planPrompt.js';
import { validatePlanProse } from './planValidator.js';

function parseJsonLoose(text) {
  const cleaned = String(text).replace(/```json/gi, '').replace(/```/g, '').trim();
  return JSON.parse(cleaned);
}

// Pure: return a copy of `plan` with per-task/per-milestone `done` set from progress,
// plus a computed progress summary. Never mutates the stored skeleton.
export function overlayProgress(plan, progress = {}) {
  const doneTasks = new Set(progress.completedTaskIds ?? []);
  const doneMs = new Set(progress.completedMilestoneIds ?? []);
  let totalTasks = 0;
  let completedTasks = 0;

  const days = (plan.days ?? []).map((d) => {
    const tasks = (d.tasks ?? []).map((t) => {
      totalTasks += 1;
      const done = doneTasks.has(t.id);
      if (done) completedTasks += 1;
      return { ...t, done };
    });
    const dayDone = tasks.length > 0 && tasks.every((t) => t.done);
    return { ...d, tasks, done: dayDone };
  });

  const milestones = (plan.milestones ?? []).map((m) => ({ ...m, done: doneMs.has(m.id) }));

  return {
    ...plan,
    days,
    milestones,
    progress: {
      completedTaskIds: [...doneTasks],
      completedMilestoneIds: [...doneMs],
      totalTasks,
      completedTasks,
      percent: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
      updatedAt: progress.updatedAt ?? null,
    },
  };
}

// Keep only the completed ids that still exist in the regenerated plan (ids are stable
// per tag+dayIndex, so a regeneration with the same shape preserves progress naturally).
function pruneProgress(plan, progress = {}) {
  const taskIds = new Set((plan.days ?? []).flatMap((d) => (d.tasks ?? []).map((t) => t.id)));
  const msIds = new Set((plan.milestones ?? []).map((m) => m.id));
  return {
    completedTaskIds: (progress.completedTaskIds ?? []).filter((id) => taskIds.has(id)),
    completedMilestoneIds: (progress.completedMilestoneIds ?? []).filter((id) => msIds.has(id)),
    updatedAt: progress.updatedAt ?? new Date(),
  };
}

export class PlanService {
  constructor({ registry, planRepo, provider, rateLimiter, aiRepo, cfg, clock = () => new Date() }) {
    this.registry = registry;
    this.planRepo = planRepo;
    this.provider = provider;
    this.rateLimiter = rateLimiter;
    this.aiRepo = aiRepo;
    this.cfg = cfg;
    this.clock = clock;
  }

  _month() { return this.clock().toISOString().slice(0, 7); }

  async _currentFingerprint(userId, platform) {
    try { const { fingerprint } = await loadBase(this.registry, userId, platform); return fingerprint; }
    catch { return null; }
  }

  // Current plan (or null). Flags `stale` when analytics changed since it was built.
  async getPlan(userId, platform) {
    const doc = await this.planRepo.find(userId, platform);
    if (!doc) return null;
    const current = await this._currentFingerprint(userId, platform);
    const stale = Boolean(current) && current !== doc.analyticsFingerprint;
    return this._shape(doc, stale);
  }

  // Generate (or replace) the plan from constraints. `preserveProgress` carries forward
  // still-valid completed ids (used by customize/regenerate).
  async generate(userId, platform, constraints = {}, { preserveProgress = false } = {}) {
    const { analytics, base, fingerprint } = await loadBase(this.registry, userId, platform);
    const skeleton = buildDeterministicPlan(base, constraints);

    const enriched = await this._enrich(userId, skeleton);

    let progress = { completedTaskIds: [], completedMilestoneIds: [], updatedAt: new Date() };
    if (preserveProgress) {
      const prior = await this.planRepo.find(userId, platform);
      if (prior) progress = pruneProgress(enriched.plan, prior.progress);
    }

    const saved = await this.planRepo.save(userId, platform, {
      profileHandle: handleOf(analytics),
      analyticsFingerprint: fingerprint,
      source: enriched.source,
      reason: enriched.reason,
      model: enriched.model,
      plan: enriched.plan,
      progress,
    });
    return this._shape(saved, false);
  }

  // Merge new constraints over the existing plan's constraints and regenerate, keeping
  // progress. This powers conversational tweaks ("more time on DP", "only 1h/day",
  // "I missed 3 days" -> shorter duration), all re-grounded through the builder.
  async customize(userId, platform, patch = {}) {
    const existing = await this.planRepo.find(userId, platform);
    const baseConstraints = existing?.plan?.constraints ?? {};
    const merged = normalizeConstraints({ ...baseConstraints, ...patch });
    return this.generate(userId, platform, merged, { preserveProgress: true });
  }

  // Toggle a task or milestone completion. Idempotent per id.
  async setProgress(userId, platform, { taskId, milestoneId, done = true }) {
    const doc = await this.planRepo.find(userId, platform);
    if (!doc) return null;
    const tasks = new Set(doc.progress?.completedTaskIds ?? []);
    const ms = new Set(doc.progress?.completedMilestoneIds ?? []);
    if (taskId) { done ? tasks.add(taskId) : tasks.delete(taskId); }
    if (milestoneId) { done ? ms.add(milestoneId) : ms.delete(milestoneId); }
    const saved = await this.planRepo.setProgress(userId, platform, {
      completedTaskIds: [...tasks], completedMilestoneIds: [...ms],
    });
    const current = await this._currentFingerprint(userId, platform);
    return this._shape(saved, Boolean(current) && current !== saved.analyticsFingerprint);
  }

  async deletePlan(userId, platform) { await this.planRepo.remove(userId, platform); }

  // Shape a stored doc into the API response (plan + progress overlay + metadata).
  _shape(doc, stale) {
    const overlaid = overlayProgress(doc.plan, doc.progress);
    return {
      ...overlaid,
      source: doc.source,
      reason: doc.reason ?? null,
      model: doc.model ?? null,
      profileHandle: doc.profileHandle ?? null,
      analyticsFingerprint: doc.analyticsFingerprint,
      stale: Boolean(stale),
      updatedAt: doc.updatedAt ?? null,
    };
  }

  // AI prose enrichment with the same guards as AiService. Returns { plan, source, reason, model }.
  async _enrich(userId, plan) {
    if (!this.cfg.enabled || !this.provider) return { plan, source: 'deterministic', reason: 'ai_disabled', model: null };
    if (!this.rateLimiter.allow(userId)) return { plan, source: 'deterministic', reason: 'rate_limited', model: null };

    const month = this._month();
    const used = await this.aiRepo.getMonthlyTokens(userId, month);
    if (used >= this.cfg.monthlyTokenBudgetPerUser) return { plan, source: 'deterministic', reason: 'budget_exceeded', model: null };

    try {
      const { system, user } = buildPlanMessages(plan);
      this.rateLimiter.record(userId);
      const { text, usage } = await this.provider.generate({
        system, user, maxTokens: this.cfg.planMaxTokens ?? this.cfg.maxTokens, temperature: this.cfg.temperature,
      });
      await this.aiRepo.recordUsage(userId, month, usage?.promptTokens ?? 0, usage?.completionTokens ?? 0);

      let ai;
      try { ai = parseJsonLoose(text); }
      catch { return { plan, source: 'deterministic', reason: 'ai_unparseable', model: null }; }

      const check = validatePlanProse(ai, plan);
      if (!check.valid) return { plan, source: 'deterministic', reason: `grounding_failed:${check.reason}`, model: null };

      return { plan: applyEnrichment(plan, ai), source: 'ai', reason: null, model: this.cfg.model };
    } catch {
      return { plan, source: 'deterministic', reason: 'ai_error', model: null };
    }
  }
}

// Overlay validated AI prose onto the deterministic plan (structure/numbers untouched).
function applyEnrichment(plan, ai) {
  const next = { ...plan, overview: { ...plan.overview } };
  if (typeof ai.summary === 'string') next.overview.targetSummary = ai.summary;
  if (typeof ai.nextSteps === 'string') next.nextSteps = ai.nextSteps;
  if (ai.perTopic && typeof ai.perTopic === 'object') {
    next.priorities = plan.priorities.map((p) =>
      typeof ai.perTopic[p.tag] === 'string' ? { ...p, why: ai.perTopic[p.tag] } : p);
  }
  return next;
}

export default PlanService;

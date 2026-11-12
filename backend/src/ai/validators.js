// Request validators for the AI plan + chat endpoints (used by the `validate` middleware,
// which runs BEFORE controllers). All bounds mirror planBuilder's PLAN_LIMITS; the builder
// still re-normalizes defensively, so these schemas are the first line, not the only one.
import { z } from 'zod';

const platform = z.object({ platform: z.string().trim().min(1).max(30) });
const tagList = z.array(z.string().trim().min(1).max(40)).max(20);

const constraints = z.object({
  durationDays: z.coerce.number().int().min(3).max(90).optional(),
  dailyMinutes: z.coerce.number().int().min(15).max(600).optional(),
  goal: z.enum(['interview', 'competitive', 'contest', 'general']).optional(),
  language: z.string().trim().max(30).nullish(),
  prioritizeTags: tagList.optional(),
  deprioritizeTags: tagList.optional(),
  excludeTags: tagList.optional(),
  learningStyle: z.enum(['balanced', 'theory-first', 'practice-first']).optional(),
  skillLevel: z.string().trim().max(40).optional(),
}).strict();

export const planSchemas = { params: platform, body: constraints };

// Customize accepts the same fields (all optional) — a patch merged over the existing plan.
export const planPatchSchemas = { params: platform, body: constraints };

export const progressSchemas = {
  params: platform,
  body: z.object({
    taskId: z.string().trim().max(120).optional(),
    milestoneId: z.string().trim().max(120).optional(),
    done: z.coerce.boolean().optional(),
  }).strict().refine((b) => b.taskId || b.milestoneId, { message: 'taskId or milestoneId is required' }),
};

export const chatSchemas = {
  params: platform,
  body: z.object({ message: z.string().trim().min(1).max(2000) }).strict(),
};

export const platformOnly = { params: platform };

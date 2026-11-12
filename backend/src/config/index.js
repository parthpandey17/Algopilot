// Centralized, validated configuration.
// WHY: config is loaded and validated ONCE at boot. If a required variable is
// missing or malformed, the process fails fast with a clear message instead of
// crashing later deep inside a request. Nothing else in the app reads process.env
// directly — they import `config`, so the env surface is a single, typed object.

import 'dotenv/config';
import { z } from 'zod';

// Coerce helpers keep .env strings (always strings) turning into real types.
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),

  // CORS: comma-separated list of allowed origins for the browser client.
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173')
    .transform((s) => s.split(',').map((o) => o.trim()).filter(Boolean)),

  // Body size guard (bytes-ish string accepted by express.json `limit`).
  BODY_LIMIT: z.string().default('100kb'),

  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),

  // The following are OPTIONAL in Stage 8.1 and will be promoted to required
  // in the stages that actually use them (DB in 8.2, auth in 8.3, AI in 8.7).
  MONGO_URI: z.string().optional(),

  // ---- Auth / JWT (Stage 8.3) ----
  // JWT_SECRET is REQUIRED in production (enforced below). In dev we fall back to a
  // clearly-insecure default so the server still boots locally.
  JWT_SECRET: z.string().optional(),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_ISSUER: z.string().default('coding-profile-analyzer'),
  REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(7),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  COOKIE_SECURE: z.coerce.boolean().default(false),
  COOKIE_SAME_SITE: z.enum(['strict', 'lax', 'none']).default('strict'),

  // ---- Google OAuth (Stage 8.3) — optional; endpoints report "not configured" if absent ----
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REDIRECT_URI: z.string().optional(),

  // ---- Rate limiting (Stage 8.3) ----
  GLOBAL_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  GLOBAL_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900_000),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
  AUTH_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900_000),

  // Cache tunables (Stage 8.2). Externalized per Phase-5 "no hard-coded constants".
  CACHE_MAX_ENTRIES: z.coerce.number().int().positive().default(5000),
  CACHE_SWEEP_INTERVAL_MS: z.coerce.number().int().positive().default(60_000),

  // Job queue tunables (Stage 8.2).
  JOB_CONCURRENCY: z.coerce.number().int().positive().default(2),
  JOB_MAX_ATTEMPTS: z.coerce.number().int().positive().default(3),
}).superRefine((data, ctx) => {
  if (data.NODE_ENV === 'production' && !data.JWT_SECRET) {
    ctx.addIssue({ path: ['JWT_SECRET'], code: z.ZodIssueCode.custom, message: 'JWT_SECRET is required in production' });
  }
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  // Do not use the app logger here — config may not exist yet.
  // eslint-disable-next-line no-console
  console.error('Invalid environment configuration:');
  for (const issue of parsed.error.issues) {
    // eslint-disable-next-line no-console
    console.error(`  - ${issue.path.join('.') || '(root)'}: ${issue.message}`);
  }
  process.exit(1);
}

export const config = Object.freeze({
  ...parsed.data,
  // Dev-only fallback so the server boots without a configured secret. Production
  // is guarded above (JWT_SECRET is required there), so this default never applies
  // in prod.
  JWT_SECRET: parsed.data.JWT_SECRET || 'dev-insecure-secret-change-me',
  GOOGLE_ENABLED: Boolean(
    parsed.data.GOOGLE_CLIENT_ID && parsed.data.GOOGLE_CLIENT_SECRET && parsed.data.GOOGLE_REDIRECT_URI,
  ),
  isProd: parsed.data.NODE_ENV === 'production',
  isDev: parsed.data.NODE_ENV === 'development',
  isTest: parsed.data.NODE_ENV === 'test',
});

export default config;

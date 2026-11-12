# Coding Profile Analyzer

Analyze competitive-programming profiles (LeetCode + Codeforces) with **platform-isolated**
analytics and **evidence-grounded** AI coaching. Full-stack: Node/Express/MongoDB API +
React/Vite SPA.

## What it does
Connect a public handle → the backend fetches public data, computes explainable per-platform
analytics (confidence, weakness ranking with evidence, difficulty zones, trends), and an AI
layer narrates coaching that only ever cites your real numbers. A guest **demo** mode shows
the whole experience with no account.

## Design principles (enforced, not aspirational)
- **Public data only** — connect by handle; no third-party credentials.
- **No unified cross-platform score** — LeetCode and Codeforces are fully independent modules;
  stats are never merged. Isolation is enforced structurally in CI (dependency-cruiser).
- **AI narrates, the engine computes** — every number comes from the deterministic engine;
  ungrounded AI output is rejected and the app falls back to a deterministic report (still 200).
- **One consistent theme** — platforms differ by name/logo/analytics, never color.

## Architecture
```
Browser ──▶ frontend (nginx: static SPA + /api proxy) ──▶ backend (Express API) ──▶ MongoDB
                                                                  └── in-memory cache + job queue
                                                                  └── OpenAI (optional; grounded)
```

## Quick start (full stack)
```bash
cp .env.example .env      # set JWT_SECRET (required); AI/OAuth optional
docker compose up --build # frontend at http://localhost:8080, API proxied at /api
```

## Deploy on Render + Vercel (no Docker)

The root `render.yaml` defines the backend as a native Node service. Use **New > Blueprint**
in Render and select this repository. When prompted for secret values, set:

- `MONGO_URI` to a MongoDB Atlas connection string
- `JWT_SECRET` to a long random value
- `CLIENT_URL` and `CORS_ORIGINS` to the deployed frontend URL, for example
  `https://algopilot.vercel.app`

After the backend deploys, copy its public URL, then create a Vercel project from this
repository with **Root Directory** set to `frontend`. Add this Vercel environment variable:

- `VITE_API_BASE_URL=https://algopilot-backend.onrender.com/api/v1`

Replace the example host with the actual Render backend URL. Redeploy Vercel after setting it.
If you change the Vercel domain, update `CLIENT_URL` and `CORS_ORIGINS` in Render to match it.
Google OAuth and OpenAI are optional; add their variables in the backend service after the
initial deploy if needed. Render's free services may sleep when idle.

## Repository
- `backend/`  — Express API (see `backend/README.md`). `npm run verify` = check + arch + 48 tests.
- `frontend/` — React SPA (see `frontend/README.md`). `npm run verify` = build + 19 tests.
- `docker-compose.yml` — Mongo + backend + frontend for local/prod-like runs.
- `Makefile` — `make up|down|logs|e2e|verify`.

## AI mentor (plans + chatbot)
On top of the grounded coaching report, two AI features extend the same principle
(**the deterministic engine is the single source of truth; AI only narrates**):

- **Personalized preparation plans** — a day/week schedule built *deterministically* from
  your weak areas and your constraints (duration, minutes/day, goal, language, learning
  style, prioritise/exclude topics). Topics, prerequisite order, allocations, difficulty
  ramp, milestones and reassessment checkpoints are all computed by the engine; the LLM
  only rewrites the prose (validated, or discarded). Live under each platform's **Plan** tab.
- **Mentor chatbot** — ask about your profile or tweak your plan conversationally. Factual
  questions ("what are my weak topics?", "why is DP weak?", "am I improving?") are answered
  **directly from the analytics**, never the LLM. Open-ended turns use the LLM with grounded
  context, and every answer is validated server-side so it can **never contradict** the
  report (a weak topic can't be called a strength). Live under each platform's **Mentor** tab.

Both degrade gracefully with no API key (deterministic plans + grounded factual chat still
work), are auth-scoped (a user only sees their own plan/history), and share the existing
cost guards (daily request limit + monthly token budget). New env: `AI_PLAN_MAX_TOKENS`,
`AI_CHAT_MAX_TOKENS` (optional; see `.env.example`). No new runtime dependencies.

## Build status
- **Phase 8 — backend: COMPLETE** (48 tests) + **AI plans & chatbot** (feature modules under `backend/src/ai/plans` + `backend/src/ai/chat`, 68 tests total, arch-clean).
- **Phase 9 — frontend: COMPLETE** (16 tests) + **Plan dashboard & Mentor chat** (19 tests total).
- **Phase 10 — integration + deployment: IN PROGRESS** (Docker stack + nginx wired; CI, e2e, docs next).

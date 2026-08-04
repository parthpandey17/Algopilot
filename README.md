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

## Repository
- `backend/`  — Express API (see `backend/README.md`). `npm run verify` = check + arch + 48 tests.
- `frontend/` — React SPA (see `frontend/README.md`). `npm run verify` = build + 16 tests.
- `docker-compose.yml` — Mongo + backend + frontend for local/prod-like runs.
- `Makefile` — `make up|down|logs|e2e|verify`.

## Build status
- **Phase 8 — backend: COMPLETE** (102 source files, 48 tests, 0 audit vulns).
- **Phase 9 — frontend: COMPLETE** (73 source files, 16 tests, code-split + a11y).
- **Phase 10 — integration + deployment: IN PROGRESS** (Docker stack + nginx wired; CI, e2e, docs next).

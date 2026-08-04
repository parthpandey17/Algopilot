# Coding Profile Analyzer — Backend

Staged implementation (Phase 8). Node 20+, ESM, Express, MongoDB (Mongoose), JWT + Google OAuth.

## Run
```bash
cp .env.example .env
npm ci
npm run dev          # or: npm start
```
MongoDB is optional in dev (server boots without it) and required in production.
Google OAuth is optional; those endpoints report "not configured" until you set the GOOGLE_* vars.

## Auth model (Stage 8.3)
- **Access token:** short-lived JWT (Bearer header).
- **Refresh token:** opaque, httpOnly cookie, rotated every use, only its SHA-256 hash stored,
  with reuse detection (replaying a rotated/revoked token revokes the whole family).
- **Google OAuth:** Authorization Code + PKCE + state.

## API (current)
```
GET  /api/v1/health                 liveness
GET  /api/v1/ready                   readiness (db + cache)
POST /api/v1/auth/register           { email, name, password } -> { user, accessToken } (+refresh cookie)
POST /api/v1/auth/login              { email, password }       -> { user, accessToken } (+refresh cookie)
POST /api/v1/auth/refresh            (refresh cookie)           -> { accessToken } (rotates cookie)
POST /api/v1/auth/logout             (refresh cookie)           -> revokes family
GET  /api/v1/auth/google             -> redirect to Google (501 if not configured)
GET  /api/v1/auth/google/callback    -> exchange + redirect to CLIENT_URL/auth/callback#access_token=...
GET  /api/v1/me                      [auth] current user
PATCH/api/v1/me                      [auth] update name/settings
POST /api/v1/me/logout-all           [auth] revoke all sessions
```

## Folder structure (Stage 8.3)
```
src/
├── app.js  server.js  config/index.js  routes/health.js
└── shared/
    ├── errors/  logger/  db/  cache/  jobs/
    ├── middleware/  (requestId, errorHandler, notFound, validate, authGuard, rateLimit)
    ├── users/       (User.model, UserRepository, userController, userRoutes)
    └── auth/        (AuthService, authController, authRoutes, validators, password,
                      jwt, refreshToken, pkce, google,
                      models/RefreshToken.model, repositories/RefreshTokenRepository)
```

## Stage status
8.1 Foundation ✅ · 8.2 Kernel ✅ · 8.3 Auth ✅ · 8.4 Connections+Sync ✅ · 8.5 LeetCode ✅ · 8.6 Codeforces ✅ · 8.7 AI ✅ · 8.8 Snapshots+Demo ✅ · 8.9 Hardening ✅ · 8.10 Test suite ✅

**Backend build (Phase 8) COMPLETE.** Next: Phase 9 (frontend), Phase 10 (integration/deploy).

## Automated test suite (8.10)

`npm test` (Node's built-in runner, no external test deps) is the single regression gate — **48 tests across 8 suites**, all with fakes (no DB, no network, no API key):

| Suite | Covers |
|---|---|
| `stats.test.js` (8) | shared statistical primitives (saturate, recency decay, slope, trend classifiers) |
| `auth.test.js` (6) | register/login, **refresh-token rotation + reuse-detection**, enumeration safety, Google link — real crypto, fake repos |
| `sync.test.js` (5) | connect→pipeline→persist, dedupe, retry→fail→connection error, **restart recovery** |
| `leetcode.test.js` (5) | normalize, **confidence renormalization**, strong/weak/untouched classification, snapshot round-trip |
| `codeforces.test.js` (5) | real per-tag accuracy, histogram + zones, weak ranking, **platform isolation (CF tags only)** |
| `ai.test.js` (6) | **grounding guardrail** + full fallback matrix (disabled/ungrounded/outage/budget/rate-limit), fingerprint cache |
| `demo.test.js` (3) | guest fixtures computed through real engines (shape parity) |
| `hardening.test.js` (10) | error envelopes, security headers, 404/401, malformed/oversized body, degradation |

Core-logic line coverage: AiService 100%, deterministic 100%, grounding 95%, AuthService 94%, overall ~84%.

```
npm run verify        # check + arch + test — the CI gate
npm run test:coverage # add a coverage table
```

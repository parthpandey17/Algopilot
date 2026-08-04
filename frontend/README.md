# Coding Profile Analyzer — Frontend (Phase 9)

React + Vite SPA for the Coding Profile Analyzer API. Single consistent developer-console
theme (no per-platform palettes); platforms are told apart by name/logo/analytics only.

## Stack
React 18 · React Router 6 · TanStack Query 5 · Tailwind CSS 3 · Recharts 2 · Vite 5

## Run
```
npm install
npm run dev       # http://localhost:5173 (proxies /api -> http://localhost:4000)
npm run build     # production bundle -> dist/
npm run preview   # serve the built bundle
```
Set `VITE_API_BASE_URL` for production (see `.env.example`). In dev the Vite proxy is used.

## Architecture notes
- **API client** (`src/lib/apiClient.js`): every call goes through one wrapper that sends
  credentials, attaches the in-memory access token, parses the backend's `{data}|{error}`
  envelope into data or a typed `ApiError`, and transparently refreshes once on an expired
  access token before retrying.
- **Auth token** (`src/lib/authToken.js`): the short-lived access token lives in memory
  only; the durable session is the backend's httpOnly refresh cookie. A reload silently
  re-establishes the session via the cookie.
- **Theme** (`src/index.css`, `tailwind.config.js`): CSS-variable tokens, light + dark,
  with `strong/stretch/weak` semantic colors that map to confidence bands (meaningful, not
  decorative). Mono face for all metrics/tags/ratings.
- **Signature**: the recurring confidence bar (strong→weak) that turns raw solves into an
  at-a-glance read on mastery.

## Build stages
9.1 Foundation ✅ · 9.2 UI + charts + 5 states ✅ · 9.3 Auth ✅ · 9.4 Connections + sync ✅ · 9.5 LeetCode views ✅ · 9.6 Codeforces views ✅ · 9.7 AI coaching ✅ · 9.8 Guest mode ✅ · 9.9 Polish + a11y ✅ · 9.10 Test suite ✅

### 9.2 — component library
- **UI primitives** (`components/ui/`): Button, Card, Badge, Tabs (accessible tablist, capability-driven), Stat, Field/Input, Spinner, Skeleton, and the signature `ConfidenceBar` (strong→weak, `role="meter"`).
- **5 UI states** (`components/states/`): Loading (content-shaped skeletons), Empty, Error (states what happened + how to proceed, no apologies), InsufficientData (distinct from empty), all funneled through `QueryBoundary` — one place that maps a TanStack Query result to the right state.
- **Charts** (`components/charts/`): ChartCard frame + TrendLineChart, BarsChart (per-bar coloring), DonutChart, ProgressRing (SVG), and a GitHub-style SVG CalendarHeatmap — limited to the Phase-7 set (line/bar/donut/heatmap/ring). Colors read from CSS-variable tokens via `lib/themeColors.js`, so charts follow the theme.

### 9.3 — auth
- **AuthContext** bootstraps the session from the httpOnly refresh cookie on mount (survives reloads without JS-stored tokens); exposes `login/register/logout/loadMe` and `status` (loading→authed|guest).
- **Login / Register** pages (client hints mirror the server's password rules) + **Continue with Google** (redirect to `/auth/google`), and **AuthCallback** which reads the access token from the OAuth redirect hash, stores it, and cleans the URL.
- **ProtectedRoute** gates authed routes (skeleton while bootstrapping, redirect to /login remembering the destination). TopNav reflects auth state.

### 9.4 — connections + sync
- **Data hooks** (`lib/hooks/`): `usePlatforms` (available + capabilities), `useConnections`, `useConnect` (202), `useRefreshConnection`, `useDisconnect`, and `useSyncStatus` which polls `GET /connections/:platform/sync` every 1.5s while pending/running, stops on terminal, then refreshes the connections list.
- **Add-platform flow** (`AddPlatformModal`): pick a live platform (coming-soon + already-connected disabled), enter the public handle, connect. Public-data-only messaging; no passwords.
- **ConnectionCard**: status badge (connected/syncing/error/stale), live `SyncProgress` (phase + %), and actions — View analytics / Refresh / Retry / Disconnect (with confirm).
- **Dashboard** lists connections through `QueryBoundary` (loading/empty/error handled), with the empty state inviting the first connection.
- Neutral `PlatformMark` (mono code + name) keeps the single theme — platforms differ by name/logo only.

> Live end-to-end (register → connect → sync) requires the backend running with MongoDB. The app builds clean and targets the verified API contract.

### 9.5 — LeetCode analytics views
`PlatformPage` is a **capability-driven** tabbed dashboard (tabs come from `/platforms/available` capabilities — contests only if `hasContests`, rating reserved for rating-based platforms). LeetCode tabs consume `/platforms/leetcode/*`:
- **Overview** — solved / acceptance / streak stats, difficulty donut, monthly submissions line, GitHub-style calendar heatmap, languages, recent solves.
- **Topics** — confidence bars (the signature) sorted strongest→weakest, plus strong/weak/untouched groupings.
- **Weak areas** — ranked `WeakAreaCard`s with the evidence detectors as plain-language chips + the metrics behind each.
- **Contests** — rating line, trend badge, and a contest history table.
- **History** — solved-over-time from daily snapshots (shows the insufficient-data state below 2 points).
Every tab routes through `QueryBoundary`, so loading/empty/error/insufficient states are consistent. Shared `WeakAreaCard` / `ClassificationChips` are built to be reused by Codeforces in 9.6.

### 9.6 — Codeforces views
Codeforces plugs into the same `PlatformPage` shell; its capabilities (`hasRatingSystem`, `hasContests`) surface a **Rating** tab automatically. Consumes `/platforms/codeforces/*`:
- **Overview** — rating / max-rating (with rank), solved, acceptance; a rating-band histogram whose bars are colored by your solve rate; calendar heatmap; languages.
- **Rating** — the full 28-band histogram + **comfort / stretch / out-of-reach zones** relative to your current rating, with avg + highest solved rating.
- **Topics** — tag confidence bars (reach-aware) + strong/weak groupings.
- **Weak areas** — reuses the shared `WeakAreaCard`, showing count / accuracy / max-solved-rating and the CF detector chips.
- **Contests** — rating-change history (colored Δ), performance-direction badge, and a rating line.
- **History** — rating over time from daily snapshots.
The shared `WeakAreaCard` / `ClassificationChips` / charts are reused unchanged — only the metric rows and field names differ (`weakTags`, `tags`, `count`), proving the components generalize across platforms while the theme stays single.

### 9.7 — AI coaching
A **Coaching** tab (live only) consuming `/platforms/:platform/ai/report`:
- **Honest source badge**: "AI-written" vs "Generated". When the backend falls back to a deterministic report, the reason is shown plainly (rate limit, budget, outage, or "didn’t pass our accuracy check") — never hidden.
- Headline + summary, strengths chips, ranked **focus areas** (`FocusAreaCard`) with the model’s explanation, the evidence reasons, and **curated resource links** (always engine-provided, never model-generated), plus a numbered **action plan**.
- **Regenerate** posts to `/ai/report/refresh` and seeds the query cache; the backend’s fingerprint cache means unchanged stats return the same report.

### 9.8 — Guest mode
Guest mode reuses the **exact same `PlatformPage`** via a small `PlatformMode` context: hooks hit `/demo/*` instead of the authed endpoints, so no view code branches (the client mirror of the backend’s Guest-Mode-as-DataSource design). Public routes:
```
/explore              pick a demo platform
/explore/:platform    full demo dashboard (mode="demo", Coaching tab hidden)
```
Verified against the running backend: all demo endpoints the guest hooks call return 200 with data.

### 9.9 — polish + accessibility
- **Dark mode**: a token-driven theme toggle in the nav, persisted, with a no-flash inline init in `index.html` (the class is set before React mounts). All colors + charts already read the tokens, so both modes just work.
- **Code-splitting**: pages are `React.lazy`-loaded and vendors split via `manualChunks`. The initial entry chunk dropped from ~274 kB to **~15 kB**; Recharts (its own ~411 kB chunk) loads only when a platform dashboard is opened. Chunk-size warning gone.
- **Resilience**: app-level `ErrorBoundary` (a page crash shows a recoverable error with the nav intact) + a router `errorElement` for load failures.
- **A11y**: skip-to-content link, `<main>` landmark, visible focus rings, `role="meter"` confidence bars, labelled icon buttons + modal, and `prefers-reduced-motion` respected.

### 9.10 — test suite (closes Phase 9)
`npm test` (Vitest + Testing Library, jsdom) is the frontend's regression gate — **16 tests across 8 files** covering the pieces with real logic:

| File | Covers |
|---|---|
| `apiClient.test.js` (4) | envelope unwrap, typed `ApiError`, bearer attach, **401 → refresh-once → retry** |
| `QueryBoundary.test.jsx` (5) | the 5-state machine (loading/error/empty/insufficient/success) |
| `bands.test.js` (2) | confidence band thresholds + `bandColor` token mapping |
| `WeakAreaCard.test.jsx` (1) | rank/tag, detector-code → label chips, metric rows |
| `TopicsTab.test.jsx` (1) | tab render with a mocked data hook (bars + classification) |
| `ConfidenceBar.test.jsx` (1) | accessible `role="meter"` with value + label |
| `reasonText.test.js` (1) | honest fallback-reason sentences |
| `authToken.test.js` (1) | in-memory token store + change subscription |

```
npm run verify   # build + test — the frontend gate
```

**Phase 9 (frontend) is COMPLETE.** Remaining: Phase 10 — integration + deployment (running the SPA against the live backend + MongoDB, environment config, and CI/CD).

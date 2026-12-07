# CommonGround — Project Audit, Phase Plan and Phase 2 Report

Status legend: **CONFIRMED** = seen directly in the code. **POTENTIAL** = needs a running app to confirm.
Nothing in this report was run in a browser or against a live database (see "What was and was not tested").

## 1. Architecture
- Frontend: Next.js 15 App Router, React 19, TypeScript, Tailwind 3, Framer Motion 11, Zustand 5 (persisted auth), TanStack Query 5, Leaflet. 54 TS/TSX files.
- Backend: FastAPI, SQLAlchemy 2, Pydantic v2, JWT (python-jose) + bcrypt (passlib). PostgreSQL via Docker (SQLite now also supported).
- Tables: users, help_requests, transactions, reviews, messages. No migration tool; `Base.metadata.create_all` on import (creates missing tables only).
- Assistant: rule-based intent engine (Telugu/English) + optional LLM phrasing, per-user rate limit, route whitelist. Voice uses browser Web Speech API.

## 2. Findings
| # | Finding | Status |
|---|---|---|
| 1 | `(app)/layout.tsx` wrapped `{children}` in `AnimatePresence mode="wait"` keyed by pathname, with `initial opacity 0 + blur`. Known to leave App Router pages blank/stuck. | CONFIRMED in code; blank page not reproduced (could not run) |
| 2 | Auth gate rendered pages before localStorage session was read; redirect to /login raced hydration | CONFIRMED (code) |
| 3 | Real login/register set the user to the demo profile (Aarav Reddy) until `/auth/me` returned; register permanently used demo badges/reviews | CONFIRMED |
| 4 | Create Request used `setTimeout` and never called the API; no coordinates sent | CONFIRMED |
| 5 | Explore, Matches, Wallet, Dashboard, Task room, Impact, Ripple used hardcoded mock data | CONFIRMED |
| 6 | Profile read-only, with fabricated reviews/badges for registered users | CONFIRMED |
| 7 | Default location was Anantapur in map, create form, mock data (backend already Nellore) | CONFIRMED |
| 8 | No error boundaries, no loading.tsx, no not-found; API errors from 422 became "[object]"-style messages | CONFIRMED |
| 9 | `verified`-privacy requests were visible to everyone via `/requests/nearby` | CONFIRMED (security) |
| 10 | No login throttling; JWT default secret has no warning | CONFIRMED (security) |
| 11 | Navbar had no links to Matches/Ripple; Google/GitHub buttons silently logged in as demo | CONFIRMED |
| 12 | Messages table existed but no endpoints; Task room chat/stage were local state only | CONFIRMED |
| 13 | README run steps use bash (`source .venv/bin/activate`), not PowerShell | CONFIRMED |
| 14 | `framer-motion ^11` with React 19 may print peer-dependency warnings on `npm install` | POTENTIAL |
| 15 | Token stored in localStorage (XSS-exposed); accepted for now, revisit in security phase | POTENTIAL |
| 16 | `/requests/{id}/matches` scans all users in Python; fine for small data, needs SQL/geo index at scale | POTENTIAL (performance) |
| 17 | Fonts loaded via CSS `@import` from Google (render-blocking); `datetime.utcnow` deprecated | POTENTIAL |
| 18 | Light mode, LOLEX, Civic, Admin, notifications, global search, Help Center: not present | Not started (later phases) |

## 3. Phase plan (remaining phases)
| Phase | Scope | Existing files touched | New | DB changes |
|---|---|---|---|---|
| 3 Design system | tokens, fonts (Inter+Manrope), light/dark, sidebar nav, buttons/cards | globals.css, tailwind.config.ts, ui/*, layout/* | theme provider | none |
| 4 Existing pages redesign | restyle all pages on new system | app/(app)/* | — | none |
| 5 3D globe | lazy WebGL globe + fallback | dashboard | components/features/globe | none |
| 6 LOLEX | listings, filters, seller dashboard, wishlist, uploads | main.py, nav | routers/marketplace, models, /lolex pages | Alembic introduced; new tables only |
| 7 Nellore Civic | complaints, uploads, status history, map, support, duplicate detection, contacts (verified sources only) | main.py, nav | routers/civic, /civic pages | new tables |
| 8 Admin | roles, RBAC, moderation, audit log | models(User.role) | routers/admin, /admin | additive column + audit table |
| 9 AI/voice/notifications/search/help | LOLA knowledge update, notifications, global search, /help | assistant/* | notifications router | notifications table |
| 10 Test/security/perf | automated tests, rate limits, headers, bundle audit | all | tests | indexes |
Every DB change from Phase 6 on will be additive via Alembic; existing records are never dropped.

## 4. Phase 2 changes (what was done)
Backend: `GET /requests/mine`, `GET /requests/{id}`, `GET|POST /requests/{id}/messages` (author/helper only), `PUT /auth/me` (whitelisted fields only), `q`/`limit`/`offset` on nearby, verified-privacy enforcement, own requests excluded from nearby, self-helper blocked, login throttle (10/min per IP+email), default-secret warning, SQLite support, lat/lng in `/auth/me`. No schema/table changes, so existing data is untouched.
Frontend: removed AnimatePresence around routes (CSS-only enter animation), hydration-gated auth, recoverable error screens (`error.tsx`, `not-found.tsx`, `loading.tsx`, account-load failure card), 401 handling, readable validation errors, cache cleared on login/logout, real data on Dashboard/Explore/Create/Matches/Wallet/Profile/Task room, profile editing, Nellore default (saved location never overwritten), demo content labelled "Demo data" / "Illustrative sample", disabled non-functional social-login buttons, Matches/Ripple added to nav, demo profile is Shaik Mudwar Masood (demo only).

## 5. What was and was not tested
Performed: Python byte-compile of all backend files; existing assistant unit tests (6/6 pass); TypeScript **syntax** parse of all 54 frontend files (0 errors).
NOT performed (no package installs available in the working environment): `npm install`, `npm run build`, type-checking, running either server, database connectivity, login/registration, any navigation test (repeat click, back/forward, refresh), browser console and backend terminal checks. The blank-page fix and all new endpoints are therefore **unverified at runtime**. Use the checklist in README ("Phase 2 verification") and send me any errors.

## 6. Needs your input / configuration
- Run the verification checklist and report any build/type errors.
- Set a real `JWT_SECRET` in `backend/.env`.
- Later phases: municipal contact numbers must come from official sources you or I can verify; nothing will be invented.

## 7. Phase 3 — Design system (implemented, not yet run)
- **Tokens:** your palette as CSS variables (`globals.css`), consumed by Tailwind (`tailwind.config.ts`) as `bg-bg`, `bg-surface`, `text-ink-1/2/3`, `bg-fg/10` (theme-aware translucent tint), `text-secondary`, `bg-violet`, `text-warn-text`, etc. Separate hand-tuned dark and light sets; light is not an inversion.
- **Theme:** `lib/theme.tsx` (no new dependency). Saved in localStorage (`cg-theme`), follows the OS until the user picks, init script prevents a flash, 0.3 s transition only during a toggle, toggle in the top bar and on login/register. The LOLA overlay is scoped to stay dark (`.theme-dark-scope`).
- **Typography:** Inter (body) + Manrope (headings) via `next/font` (downloaded at build time; the Google `@import` is gone). 16 px body, 11–12 px minimum for labels.
- **Navigation:** collapsible sidebar with expandable groups (state remembered), top bar (credits, theme, account menu with log out), mobile slide-in drawer (Escape closes, focus trapped and restored) plus the existing bottom bar. Mobile now reaches Matches, Impact and Ripple, which it could not before.
- **Components:** Button (primary, secondary, outline, ghost, danger, sizes sm/md/lg/icon, loading + disabled states, reduced-motion aware), GlassCard, Chip, FloatingInput, `.field` class. Glass blur reduced 30 px → 16 px; mesh background lighter, static on phones.
- **Accessibility:** focus rings, `aria-current`, `aria-expanded`, labelled icon buttons, 44 px targets for primary controls, 16 px inputs on mobile (no iOS zoom), reduced-motion rules, status never by colour alone on the new pieces.
- **Contrast (computed, WCAG):** dark body 18.4:1, secondary text 8.4:1, muted 4.9:1 on page / 4.9 on cards; light body 16.7:1, secondary 9.7:1, muted 5.8:1, links 4.7:1; white on buttons ≥5.7:1. Deviation from your spec: dark muted text is `#7A869B` instead of `#737F95` (the latter measured 4.4:1 on cards).
- **Brand colours on buttons:** the primary gradient is blue→violet rather than blue→cyan, because white text on cyan only reaches ~1.7:1.
- **Known gaps (Phase 4):** pages are re-coloured, not yet re-laid-out; some small helper text is still 12 px; the login hero scene and Ripple canvas still use fixed colours; LOLA stays dark in light mode by design.
- **Not verified:** build, type-check, and a visual check in both themes. Please open each page in light and dark and send screenshots of anything unreadable.


## 8. Phase 4+ — Design system, fixes and performance (Track B)
**Changed (implemented, not yet built/run):**
- Design system: token colours for light/dark (`--c-*` RGB triplets), new primitives (Skeleton, Badge, PageHeader, EmptyState, Textarea, Select, Modal, Toast), `glass-flat` cards, reduced blur (8/12px), `content-visibility` for long sections, `overflow-x: clip`, scroll-margin for anchors.
- Redesigned: login, register, dashboard, explore, create, matches, task room, wallet, profile, impact, ripple, navbar, bottom nav, footer, error/not-found/loading screens.
- Fixes (CONFIRMED by reading code): impact page referenced a non-existent `m.s` field and used scroll-linked fades; area chart could emit NaN / duplicate SVG gradient ids (now `src/lib/chart-math.ts`, unit-tested); Remember-me checkbox did nothing (now `setRemember` before `setSession`); login hero used fixed colours invisible in light mode; ripple graph/map/helper card used hardcoded colours; the login page claimed "3 neighbours within 2 km can help with Python" (fabricated, removed); register had a non-functional photo upload (removed); waveform Uint8Array typing.
- LOLA stays dark in both themes via `.theme-dark-scope` redeclaring every token.
**Intentional fixed colours:** LOLA gradients/shadows (always-dark brand), brand `grad-*` gradients, the Google logo SVG, assistant canvas particles/robot.
**Verified:** chart-math unit tests (8 pass, `npm test`); stub type-check of Track B files (no errors in them).
**NOT verified:** `next build`, ESLint, any browser/visual/responsive/Lighthouse test, backend tests, performance numbers, screen-reader behaviour. POTENTIAL risks: hardcoded colours remaining in assistant/civic files outside Track B; stub checker cannot catch real React/Next typing issues.

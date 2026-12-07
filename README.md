# COMMONGROUND — The Community Help Exchange

Connect. Support. Grow Together.

Designed & built by **Shaik Mudwar Masood** · [mudwarmasood20@gmail.com](mailto:mudwarmasood20@gmail.com) · [LinkedIn](https://www.linkedin.com/in/shaik-mudwar-masood-470779353)

## Stack
- **Frontend:** Next.js 15, TypeScript, Tailwind CSS, Framer Motion, React Query, Zustand, Leaflet
- **Backend:** FastAPI, SQLAlchemy 2, PostgreSQL, JWT, Pydantic v2

## Run it (Windows 11 / PowerShell)

```powershell
# 1. Backend  (API docs: http://localhost:8000/docs)
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1        # if blocked: Set-ExecutionPolicy -Scope Process Bypass
pip install -r requirements.txt
Copy-Item .env.example .env
# Database: `docker compose up -d` (PostgreSQL) from the project root, or switch DATABASE_URL in backend\.env to the SQLite line.
# Migrations run on startup (AUTO_MIGRATE); to run them manually: alembic upgrade head
python -m app.cli create-admin --email you@example.com      # promotes/creates an admin (see `python -m app.cli --help`)
python -m app.cli seed-demo-lolex                           # OPTIONAL: labelled demo marketplace listings
uvicorn app.main:app --reload

# 2. Frontend  (http://localhost:3000) -- second PowerShell window
cd frontend
Copy-Item .env.example .env.local
npm install
npm run dev
npm test          # unit tests for the chart maths
```

**Try Demo Login** on the login page opens the app with clearly labelled sample data (no backend needed, nothing is saved). Create a real account for live data.

### Key environment variables (`backend\.env`, `frontend\.env.local`)
| Variable | Purpose |
|---|---|
| `APP_ENV` | `development` or `production` (production enforces stricter checks) |
| `JWT_SECRET` | Signing key. Set a long random value; never commit it |
| `DATABASE_URL` | PostgreSQL or SQLite URL |
| `CORS_ORIGINS` | Allowed frontend origins |
| `AUTO_MIGRATE` | Apply Alembic migrations on startup |
| `UPLOAD_DIR`, `MAX_UPLOAD_MB` | Where uploads go and their size limit |
| `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL` | Optional LLM phrasing for LOLA (rules-only without them) |
| `NEXT_PUBLIC_API_URL` | Backend origin used by the frontend |

Backup (PostgreSQL): `pg_dump -U <user> -d <db> -f backup.sql`. Back up before running migrations on real data.

### Appearance
Light and dark themes use CSS-variable colour tokens (`frontend/src/app/globals.css`). The LOLA assistant overlay is always dark by design (`.theme-dark-scope`). "Stay signed in" on the login page chooses localStorage (persists) or sessionStorage (ends with the browser session).

## Screens
Login / Register / Dashboard (with 3D globe) / Create Request / Explore / Matches / Task Room / Wallet / Impact / Ripple / Profile, plus LOLEX marketplace, Nellore Civic, Notifications, Help and Admin (built by separate work streams -- see `docs/PROJECT_AUDIT_AND_PLAN.md`).

## Project structure
```
frontend/src
  app/(auth)      login, register
  app/(app)       dashboard, explore, create, matches, tasks/[id], wallet, impact, ripple, profile, lolex, civic, admin, help, notifications
  components/ui         design-system primitives (GlassCard, Button, Modal, Toast, Skeleton, Badge, PageHeader, EmptyState, charts...)
  components/layout     navbar, bottom nav, footer
  components/features   ripple graph, map, helper card, globe, search, notifications
  lib (api, chart-math, theme...) · stores · types
frontend/tests          node:test unit tests
backend/app             routers, services, models, schemas, security, cli, migrate
backend/alembic         migrations (additive only)
```

## LOLA AI chatbot + Telugu voice assistant

Glassmorphism "neon" assistant (see `frontend/src/components/assistant`). Floating orb (bottom-right) opens the chat; the mic shortcut — and **Talk to LOLA** on Home — opens the voice assistant.

**How it works**
- **Voice in:** browser Web Speech API (`te-IN` / `en-IN`) after an explicit microphone-permission request. The waveform and orb are driven by the live microphone signal (Web Audio `AnalyserNode`); the "speaking" animation is driven by speech word-boundary events. Idle = no fake motion.
- **Voice out:** `speechSynthesis`. If the device has no Telugu voice, the reply is shown as text with a notice instead of being read by the wrong voice.
- **Brain:** `POST /api/v1/assistant/chat` (JWT required). Deterministic intent engine for Telugu / English / Teluglish + website knowledge base (`backend/app/services/assistant/knowledge.py`). Personal facts (points, members helped, history, nearby requests) are read from the database for the **current user only**.
- **Optional LLM:** set `AI_PROVIDER` (`anthropic` or `openai`-compatible), `AI_API_KEY`, `AI_MODEL` in `backend/.env`. The model only *phrases* answers from verified facts; it cannot run queries or trigger actions. Without a key the assistant runs in rules-only mode. Keys never reach the frontend. Provider failures fall back to the rule-based answer.
- **Security:** navigation limited to a route whitelist (frontend + backend), input length limits, per-user rate limit (20 req/min), logout clears stored chat.

**Browser support:** Telugu speech recognition works best in Chrome/Edge (Android/Windows). Firefox/Safari lack it — the chat still works by typing.

**Not available yet (the assistant says so instead of pretending):** LOLEX marketplace, rented houses, light mode, profile editing.

Tests: `cd backend && python tests/test_assistant_engine.py`

## Status / known limitations (honest)
- **Not built or browser-tested in the authoring environment.** `npm install`, `next build`, ESLint, Lighthouse and visual checks were not run. Code was only checked with a stub-based TypeScript pass and `npm test` (chart-math, 8 tests). Expect small fixes on first `npm run build`; verify light/dark, mobile widths and the globe in a real browser.
- Backend API tests were not run in the authoring environment.
- The 3D globe needs `three`, `topojson-client` and `world-atlas` installed (`npm install`).
- No payment processing: credits are internal community credits; marketplace deals are arranged between users.
- No municipal/government integration: Nellore Civic reports are stored by this app only and are not forwarded to any authority.
- The session token lives in browser storage (localStorage or sessionStorage), not an httpOnly cookie. The rate limiter is in-process (per server instance).
- Google/GitHub sign-in buttons are disabled placeholders (no OAuth).
- Ripple graph and Impact growth/story sections use illustrative sample data and are labelled as such.
- LOLA voice depends on browser Web Speech support (Chrome/Edge best); typing always works.

Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved. See `LICENSE`.

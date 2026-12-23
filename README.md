# Photography Gallery Platform

Private client galleries for a photographer, built with Next.js (App Router, TypeScript, Tailwind), PostgreSQL (Neon) via Drizzle ORM, and Redis (Upstash). See [docs/](docs/) for the PRD, architecture and delivery plan.

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in the values (see below)
npm run dev
```

Open http://localhost:3000.

## Environment variables

Secrets live in `.env.local`, which is gitignored. Never commit real values, and never paste them in issues, PRs or chat. `.env.example` is the committed template listing every variable.

| Variable | Where to get it |
| --- | --- |
| `DATABASE_URL` | Neon console, pooled connection string |
| `DATABASE_URL_UNPOOLED` | Neon console, direct connection string (used for migrations) |
| `UPSTASH_REDIS_REST_URL` | Upstash console, database, REST API |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash console, database, REST API (regular token, not read-only) |
| `SESSION_IDLE_SECONDS` | Optional. Inactivity timeout for sessions, in seconds (default `1800`, min `5`). Set e.g. `20` locally to test expiry |

The app validates required variables on startup (`src/lib/env.ts`). A missing or malformed variable stops it with an error that names the variable, never its value.

When you add a new variable: add it to `.env.example` (placeholder only) and to the schema in `src/lib/env.ts`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js dev server, production build, run build |
| `npm run lint` / `typecheck` / `test` | ESLint, TypeScript check, Vitest unit tests (also run by CI on every push and PR) |
| `npm run db:generate` / `db:migrate` / `db:studio` | Drizzle migrations and studio |
| `npm run db:check` / `redis:check` | Verify the Postgres / Redis connection |

## Deploys (Vercel)

- Every pull request gets a **preview deployment**; merging to `main` updates the **production/staging** deployment.
- Set the environment variables above in the Vercel project (Settings, Environment Variables). Use the Neon `dev` branch and a non-production Upstash database for **Preview**, and the real ones for **Production**. Never commit them.
- After a deploy, open `/api/health`. It returns `{"status":"ok","database":"ok","redis":"ok"}` (HTTP 200) when both services are reachable, or HTTP 503 with `"error"` for the failing one. It never returns connection details.

# Setup Guide

Get the monorepo from a fresh clone to a running app in one command.

## TL;DR

```bash
bun install          # if you haven't already
docker compose up -d # starts local Redis
bun run setup        # scaffolds env files, validates, generates client, pushes schema, seeds the graph
bun run dev          # starts every app
```

If `bun run setup` stops asking for `DATABASE_URL`, fill it into `.env` (see
[Environment](#environment)) and run `bun run setup` again. It's safe to re-run.

## Prerequisites

- **[bun](https://bun.sh) ≥ 1.3.14** — the package manager and script runner for this repo.
- **[Docker](https://www.docker.com)** — runs local Postgres + Redis via `docker-compose.yml` (`docker compose up -d`).
- Accounts / credentials for the cloud services below (all have free tiers):
  - **[Finnhub](https://finnhub.io)** — market data for the web app.
  - **[Google AI Studio](https://aistudio.google.com)** — Gemini API key.

> Postgres and Redis both run locally via Docker Compose (`docker compose up -d`).
> You can still point `DATABASE_URL` at a hosted Postgres (e.g. [Neon](https://neon.tech))
> instead — the schema uses the plain `postgresql` provider either way.

## What `bun run setup` does

`scripts/setup.ts` runs these steps in order. It is **idempotent** — re-running
it never overwrites your filled-in secrets and skips work that's already done.

| Step | Action |
| --- | --- |
| 1 | Check `bun` is installed and recent enough. |
| 2 | Scaffold `.env`, `apps/api/.env`, `apps/jobs/.env` from their `.env.example` templates (only if missing). |
| 3 | Validate env. **Stops** if `DATABASE_URL` is empty; warns about other missing keys. |
| 4 | `bun install`. |
| 5 | `bun run db:generate` — generate the Prisma client. |
| 6 | `bun run db:push` — create the schema (`entities`, `entity_relations`, the `trigger` tables). |
| 7 | Seed the knowledge graph (`packages/db/src/seed-kg.ts`) — entities + Wikidata-derived relations. |

Flags: `--dry-run` (checks only — steps 1–3, touches nothing), `--skip-install`,
`--skip-seed` (faster re-runs).

```bash
bun run setup --dry-run                  # verify env without installing/pushing/seeding
bun run setup --skip-install --skip-seed
```

## Environment

Secrets live in three files. `bun run setup` creates them from templates; you
fill in the values. Use `bun run check-env` at any time to see what's still missing.

### `.env` (repo root) — the important one

Read by Turborepo (`globalEnv`) and the database client/seed.

| Key | Required for | Notes |
| --- | --- | --- |
| `DATABASE_URL` | **everything** | Postgres connection string — defaults to the local Docker Compose instance (`postgresql://myuser:secret@localhost:5432/fyp`). Setup can't proceed without it. |
| `REDIS_URL` | jobs | Local Redis connection URL (defaults to `redis://localhost:6379`, started via `docker compose up -d`). |
| `FINNHUB_API_KEY` | web | Finnhub market data. |
| `GEMINI_API_KEY` | api | Google Gemini key. |
| `GEMINI_MODEL` | api (optional) | Defaults to `gemini-3.1-flash`. |
| `ZERODHA_API_KEY` | web portfolio sync (optional) | Kite Connect API key for Zerodha holdings. |
| `ZERODHA_API_SECRET` | web portfolio sync (optional) | Kite Connect API secret. Keep server-side only. |

For Zerodha sync, create a Kite Connect app and set its redirect URL to:

```text
http://localhost:3000/api/broker/zerodha/callback
```

Groww and INDmoney do not expose an equivalent official retail holdings API in
this app, so the portfolio screen supports them through CSV/manual import.

### `apps/api/.env`
`GEMINI_API_KEY` (required), `GEMINI_MODEL` (optional).

### `apps/jobs/.env`
`PORT` (optional, defaults to `3003`). Runs as a Fastify server exposing
`POST /jobs/poll-rss-sources` and `POST /jobs/ingest-rss`; wire an external
scheduler (cron, GitHub Actions, etc.) to call `/jobs/poll-rss-sources` every
15 minutes.

## Useful scripts

| Command | What it does |
| --- | --- |
| `bun run setup` | Full setup (the steps above). |
| `bun run check-env` | Report missing required/optional env keys; exits non-zero if any required key is missing. |
| `bun run dev` | Run all apps: web `:3000`, docs `:3001`, api `:3002` (watch), jobs `:3003` (watch). |
| `bun run db:setup` | Generate the Prisma client and push the schema (no seed). |
| `bun run seed` | Re-seed the knowledge graph. |
| `bun run db:push` | Push `schema.prisma` to the DB. |
| `bun run build` | Build everything. |
| `cd packages/db && bun run db:studio` | Open Prisma Studio to browse the DB. |
| `docker compose up -d` | Start local Redis. |
| `docker compose down` | Stop local Redis. |

## Verifying it worked

After `bun run setup` and `bun run dev`, open the web app at
<http://localhost:3000> and go to the knowledge-graph page. The graph should
render from the database (the `/api/graph` endpoint returns seeded nodes). If the
DB were empty, the UI falls back to static demo data from `apps/web/lib/mock-data.ts`.

See [`KNOWLEDGE_GRAPH.md`](./KNOWLEDGE_GRAPH.md) for how the graph data is sourced and rendered.

## Troubleshooting

- **Setup stops at "DATABASE_URL is not set"** — fill `DATABASE_URL` in `.env` and re-run.
- **`bun: command not found`** — install bun: `curl -fsSL https://bun.sh/install | bash`.
- **Database connection failed** — check the Neon connection string is the *pooled*
  one and includes `?sslmode=require`; the client strips `sslmode` and applies TLS itself.
- **Seed failed on Wikidata** — it's wrapped and non-fatal; just run `bun run seed` again.
- **Want a clean DB reset** — `cd packages/db && bun run db:reset` (drops and recreates), then `bun run seed`.

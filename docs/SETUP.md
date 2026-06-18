# Setup Guide

Get the monorepo from a fresh clone to a running app in one command.

## TL;DR

```bash
bun install          # if you haven't already
bun run setup        # scaffolds env files, validates, generates client, pushes schema, seeds the graph
bun run dev          # starts every app
```

If `bun run setup` stops asking for `DATABASE_URL`, fill it into `.env` (see
[Environment](#environment)) and run `bun run setup` again. It's safe to re-run.

## Prerequisites

- **[bun](https://bun.sh) ≥ 1.3.14** — the package manager and script runner for this repo.
- Accounts / credentials for the cloud services below (all have free tiers):
  - **[Neon](https://neon.tech)** — Postgres database (`DATABASE_URL`).
  - **[Upstash](https://upstash.com)** — Redis for rate limiting in jobs.
  - **[Finnhub](https://finnhub.io)** — market data for the web app.
  - **[Google AI Studio](https://aistudio.google.com)** — Gemini API key.
  - **[Trigger.dev](https://trigger.dev)** — background jobs.

> No local database or Redis is required — both run in the cloud (Neon + Upstash).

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
| `DATABASE_URL` | **everything** | Neon pooled connection string. Setup can't proceed without it. |
| `UPSTASH_REDIS_REST_URL` | jobs | Upstash Redis REST URL. |
| `UPSTASH_REDIS_REST_TOKEN` | jobs | Upstash Redis REST token. |
| `FINNHUB_API_KEY` | web | Finnhub market data. |
| `GEMINI_API_KEY` | api | Google Gemini key. |
| `GEMINI_MODEL` | api (optional) | Defaults to `gemini-3.1-flash`. |
| `TRIGGER_SECRET_KEY` | jobs | Trigger.dev secret key. |
| `TRIGGER_PROJECT_REF` | jobs | Trigger.dev project ref. |

### `apps/api/.env`
`GEMINI_API_KEY` (required), `GEMINI_MODEL` (optional).

### `apps/jobs/.env`
`TRIGGER_SECRET_KEY`, `TRIGGER_PROJECT_REF`.

## Useful scripts

| Command | What it does |
| --- | --- |
| `bun run setup` | Full setup (the steps above). |
| `bun run check-env` | Report missing required/optional env keys; exits non-zero if any required key is missing. |
| `bun run dev` | Run all apps: web `:3000`, docs `:3001`, api (watch), jobs (`trigger dev`). |
| `bun run db:setup` | Generate the Prisma client and push the schema (no seed). |
| `bun run seed` | Re-seed the knowledge graph. |
| `bun run db:push` | Push `schema.prisma` to the DB. |
| `bun run build` | Build everything. |
| `cd packages/db && bun run db:studio` | Open Prisma Studio to browse the DB. |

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

Macro indicators (Nifty 50, crude, USD/INR, etc.)

NSE / Yahoo Finance / EIA / GoldAPI / RBI
        ↓ (live HTTP calls)
apps/jobs/src/jobs/ingest-macro.ts
        ↓ writes
MacroObservation table (Postgres)
        ↓ reads latest per indicator
apps/web/app/api/macro/route.ts
        ↓ fetch("/api/macro")
Dashboard + Macro Monitor pages
ingest-macro.ts isn't scheduled automatically — it only runs when something calls POST /jobs/ingest-macro on the Fastify server (apps/jobs/src/server.ts). Right now that's you, manually (or an external cron you set up, same as the RSS poller). Each run fetches fresh numbers and appends a new observation row; the API always serves whatever's most recent.

Signal Feed (news headlines)

RSS feeds / Finnhub
        ↓
apps/jobs/src/jobs/ingest-rss.ts (also cron-triggered)
        ↓ writes
Article table
        ↓ reads + computes density/category on the fly
apps/web/app/api/signals/route.ts
        ↓
Dashboard "Signal Feed" widget
This is why it showed "No ingested articles yet" in the screenshot — no RSS poll has run in your dev DB yet. Same fix: trigger POST /jobs/poll-rss-sources.

Knowledge Graph

Wikidata SPARQL + curated causal-edge list
        ↓ (one-time/manual)
packages/db/src/seed-kg.ts  (bun run seed-kg)
        ↓ writes
Entity / EntityRelation tables
        ↓
apps/web/app/api/graph/route.ts → useGraphData() hook
This one's not a recurring job — it's a seed script you re-run when you want to refresh/expand the curated entity set.

Portfolio

Zerodha Kite Connect API (live, on-demand, never stored)
        +
ThesisNote table (you fill this in via the "+ Add thesis" form)
        ↓ merged by ticker at request time
apps/web/app/api/portfolio/route.ts
        ↓
Dashboard, Portfolio page, ticker drawer, stock page
Holdings are always fetched fresh from Zerodha on each request — nothing about your positions is cached in the DB. Only the thesis text/target/status you type in is persisted.

Research

Your question
        ↓ POST
apps/api (Hono service, port 3002)
        ↓ Gemini grounded search (live Google Search) → structured causal analysis
Returned directly to the browser (not stored server-side; only your local conversation history is saved in localStorage)
The one manual step you actually need to run for the dashboard to look "alive" right now:


curl -X POST http://localhost:3003/jobs/ingest-macro
curl -X POST http://localhost:3003/jobs/poll-rss-sources
After that, refresh the dashboard and both the Macro Snapshot and S
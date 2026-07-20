import Fastify from "fastify";
import { z } from "zod";
import { ingestRss } from "./jobs/ingest-rss.js";
import { pollRssSources } from "./jobs/poll-rss-sources.js";
import { ingestMacro } from "./jobs/ingest-macro.js";

const app = Fastify({ logger: true });

const ingestRssBody = z.object({
  sourceId: z.string(),
  url: z.string().url(),
});

app.get("/health", async () => ({ status: "ok" }));

// Also runs on an in-process hourly timer below; kept as an HTTP endpoint
// for manual triggers and any external scheduler.
app.post("/jobs/poll-rss-sources", async (_request, reply) => {
  try {
    const result = await pollRssSources();
    return result;
  } catch (err) {
    app.log.error(err);
    return reply.status(500).send({ error: "poll-rss-sources failed" });
  }
});

app.post("/jobs/ingest-rss", async (request, reply) => {
  const parsed = ingestRssBody.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: parsed.error.flatten() });
  }

  try {
    const result = await ingestRss(parsed.data);
    return result;
  } catch (err) {
    app.log.error(err);
    return reply.status(500).send({ error: "ingest-rss failed" });
  }
});

// Called by an external scheduler (cron) — real macro data (RBI, NSE, EIA,
// GoldAPI, Yahoo Finance fallbacks). See ingest-macro.ts for source details.
app.post("/jobs/ingest-macro", async (_request, reply) => {
  try {
    const result = await ingestMacro();
    return result;
  } catch (err) {
    app.log.error(err);
    return reply.status(500).send({ error: "ingest-macro failed" });
  }
});

const port = Number(process.env["PORT"] ?? 3003);

app.listen({ port, host: "0.0.0.0" }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});

// News feed goes stale without a running scheduler, and no external cron is
// wired up for this project yet, so poll RSS sources on an in-process timer.
const RSS_POLL_INTERVAL_MS = 60 * 60 * 1000;

async function runScheduledRssPoll() {
  try {
    const result = await pollRssSources();
    app.log.info(result, "scheduled poll-rss-sources run");
  } catch (err) {
    app.log.error(err, "scheduled poll-rss-sources run failed");
  }
}

void runScheduledRssPoll();
setInterval(runScheduledRssPoll, RSS_POLL_INTERVAL_MS);

// Same problem for macro indicators — the /jobs/ingest-macro route only ever
// ran when someone curled it by hand, so the monitor silently went stale.
const MACRO_INGEST_INTERVAL_MS = 15 * 60 * 1000;

async function runScheduledMacroIngest() {
  try {
    const result = await ingestMacro();
    app.log.info(result, "scheduled ingest-macro run");
  } catch (err) {
    app.log.error(err, "scheduled ingest-macro run failed");
  }
}

void runScheduledMacroIngest();
setInterval(runScheduledMacroIngest, MACRO_INGEST_INTERVAL_MS);

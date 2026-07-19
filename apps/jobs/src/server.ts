import Fastify from "fastify";
import { z } from "zod";
import { ingestRss } from "./jobs/ingest-rss.js";
import { pollRssSources } from "./jobs/poll-rss-sources.js";

const app = Fastify({ logger: true });

const ingestRssBody = z.object({
  sourceId: z.string(),
  url: z.string().url(),
});

app.get("/health", async () => ({ status: "ok" }));

// Called by an external scheduler (cron) every 15 minutes.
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

const port = Number(process.env["PORT"] ?? 3003);

app.listen({ port, host: "0.0.0.0" }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});

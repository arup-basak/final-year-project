import { prisma } from "@repo/db";
import { ingestRss } from "./ingest-rss.js";

export async function pollRssSources() {
  const sources = await prisma.source.findMany({
    where: { enabled: true, transport: "rss" },
    select: { id: true, name: true, config: true },
  });

  console.log(`Polling ${sources.length} RSS source(s)`);

  let triggered = 0;
  const failures: { sourceId: string; error: string }[] = [];

  for (const source of sources) {
    const config = source.config as { url?: string };
    if (!config.url) {
      console.warn(`Source ${source.name} has no url in config, skipping`);
      continue;
    }

    try {
      await ingestRss({ sourceId: source.id, url: config.url });
      triggered++;
    } catch (err) {
      console.error(`Ingest failed for source ${source.name}:`, err);
      failures.push({
        sourceId: source.id,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return { triggered, failures };
}

import { schedules } from "@trigger.dev/sdk";
import { prisma } from "@repo/db";
import { ingestRss } from "./ingest";

export const pollRssSources = schedules.task({
  id: "poll-rss-sources",
  cron: "*/15 * * * *",
  run: async () => {
    const sources = await prisma.source.findMany({
      where: { enabled: true, transport: "rss" },
      select: { id: true, name: true, config: true },
    });

    console.log(`Scheduling ingest for ${sources.length} RSS source(s)`);

    for (const source of sources) {
      const config = source.config as { url?: string };
      if (!config.url) {
        console.warn(`Source ${source.name} has no url in config, skipping`);
        continue;
      }
      await ingestRss.trigger({ sourceId: source.id, url: config.url });
    }

    return { triggered: sources.length };
  },
});

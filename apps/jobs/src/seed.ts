import { prisma, SourceTier, SourceTransport } from "@repo/db";

const V1_SOURCES = [
  // ── Free firehose: RSS ─────────────────────────────────────────────────────
  {
    name: "yahoo-finance-rss",
    tier: SourceTier.free_firehose,
    transport: SourceTransport.rss,
    config: { url: "https://finance.yahoo.com/news/rssindex" },
  },
  {
    name: "reuters-business-rss",
    tier: SourceTier.free_firehose,
    transport: SourceTransport.rss,
    config: { url: "https://feeds.reuters.com/reuters/businessNews" },
  },
  {
    name: "cnbc-top-news-rss",
    tier: SourceTier.free_firehose,
    transport: SourceTransport.rss,
    config: { url: "https://www.cnbc.com/id/100003114/device/rss/rss.html" },
  },
  {
    name: "marketwatch-top-stories-rss",
    tier: SourceTier.free_firehose,
    transport: SourceTransport.rss,
    config: { url: "https://feeds.content.dowjones.io/public/rss/mw_topstories" },
  },
  // ── Surgical paid: Finnhub ─────────────────────────────────────────────────
  {
    name: "finnhub-general-news",
    tier: SourceTier.surgical_paid,
    transport: SourceTransport.rest,
    config: {
      baseUrl: "https://finnhub.io/api/v1",
      category: "general",
      language: "en",
      // 60 req/min limit; bucket sized to ~85% → 51 req/min
      rateLimit: { requestsPerMinute: 51 },
    },
  },
] as const;

export async function seedSources(): Promise<void> {
  let seeded = 0;

  for (const source of V1_SOURCES) {
    const result = await prisma.source.upsert({
      where: { name: source.name },
      create: {
        ...source,
        config: source.config as object,
        cursor: { create: {} },
      },
      update: {},
      select: { id: true, name: true },
    });
    console.log(`  • ${result.name} (${result.id})`);
    seeded++;
  }

  console.log(`\nseeded / verified ${seeded} sources`);
}

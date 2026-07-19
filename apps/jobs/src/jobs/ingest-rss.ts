import Parser from "rss-parser";
import { createHash } from "crypto";
import { prisma } from "@repo/db";
import { withRetry } from "../lib/retry.js";

const rssParser = new Parser({
  timeout: 10_000,
  headers: { "User-Agent": "MarketMindBot/1.0" },
});

function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

function canonicalize(raw: string): string {
  try {
    const u = new URL(raw);
    ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].forEach((p) =>
      u.searchParams.delete(p)
    );
    return u.toString();
  } catch {
    return raw;
  }
}

// Nil UUID as storyId placeholder until clustering runs (Phase 6)
const NIL_UUID = "00000000-0000-0000-0000-000000000000";

export interface IngestRssPayload {
  sourceId: string;
  url: string;
}

export async function ingestRss(payload: IngestRssPayload) {
  return withRetry(() => runIngestRss(payload), {
    maxAttempts: 3,
    factor: 2,
    minTimeoutInMs: 1_000,
    maxTimeoutInMs: 30_000,
    randomize: true,
  });
}

async function runIngestRss({ sourceId, url }: IngestRssPayload) {
  const feed = await rssParser.parseURL(url);

  let processed = 0;
  let skipped = 0;
  let latestPublishedAt: Date | null = null;

  for (const item of feed.items) {
    const rawKey = item.guid ?? item.link ?? item.title ?? "";
    if (!rawKey) {
      skipped++;
      continue;
    }

    const dedupKey = sha256(rawKey);

    const existing = await prisma.rawEvent.findFirst({
      where: { dedupKey },
      select: { id: true },
    });

    if (existing) {
      skipped++;
      continue;
    }

    await prisma.rawEvent.create({
      data: {
        sourceId,
        raw: item as object,
        dedupKey,
        processed: false,
      },
    });

    const pubDateStr = item.pubDate ?? item.isoDate;
    const publishedAt = pubDateStr ? new Date(pubDateStr) : new Date();

    if (!latestPublishedAt || publishedAt > latestPublishedAt) {
      latestPublishedAt = publishedAt;
    }

    const articleUrl = item.link ?? url;
    const canonicalUrl = canonicalize(articleUrl);
    const title = (item.title ?? "Untitled").trim();

    await prisma.article.upsert({
      where: { dedupKey },
      create: {
        storyId: NIL_UUID,
        dedupKey,
        sourceId,
        url: articleUrl,
        canonicalUrl,
        title,
        summary: item.contentSnippet ?? item.content ?? null,
        publishedAt,
        tickers: [],
        sentiment: null,
      },
      update: {
        // Never mutate publishedAt — dual-timestamp invariant
        title,
        summary: item.contentSnippet ?? item.content ?? null,
      },
    });

    await prisma.rawEvent.updateMany({
      where: { dedupKey },
      data: { processed: true },
    });

    processed++;
  }

  await prisma.sourceCursor.upsert({
    where: { sourceId },
    create: {
      sourceId,
      lastPublishedAt: latestPublishedAt ?? undefined,
      lastRunAt: new Date(),
    },
    update: {
      ...(latestPublishedAt && { lastPublishedAt: latestPublishedAt }),
      lastRunAt: new Date(),
    },
  });

  return { processed, skipped };
}

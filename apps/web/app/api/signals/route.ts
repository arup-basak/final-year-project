import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@repo/db";
import type { Signal, SignalCategory } from "@/lib/types";

const SDS_INGEST_THRESHOLD = 0.4;

function tierToBaseDensity(tier: string): number {
  if (tier === "surgical_paid") return 0.72;
  if (tier === "primary_source") return 0.60;
  return 0.45; // free_firehose
}

// Ordered by specificity — first match wins
function deriveCategory(title: string): SignalCategory {
  if (/contradict|retract|backtrack|u-turn|flip-flop|deny|reversal|lied/i.test(title))
    return "Credibility";
  if (/sebi|circular|ministry|policy|ban|tariff|sanction|regulation|central bank|rbi|fed\b|norms/i.test(title))
    return "Regulatory";
  if (/rate|inflation|gdp|forex|currency|yield|liquidity|repo|basis point|bps|usd|eur|inr|cpi|ppi/i.test(title))
    return "Macro";
  if (/revenue|profit|eps|guidance|earnings|quarter|q[1-4]\b|fy\d{2}|pat\b|ebitda|margin|deal|aum|volume|tcv/i.test(title))
    return "Earnings";
  if (/crude|oil|gold|silver|steel|copper|palm|wheat|gas|coal|metal|barrel|tonne/i.test(title))
    return "Commodity";
  return "Generic";
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const categoryParam = searchParams.get("category") as SignalCategory | null;
  const actionParam = searchParams.get("action") as "INGEST" | "DISCARD" | null;
  const minDensityParam = searchParams.get("minDensity");
  const search = searchParams.get("search")?.trim() ?? "";
  const limit = Math.min(Number(searchParams.get("limit") ?? "200"), 500);
  const minDensity = minDensityParam ? Number(minDensityParam) : 0;

  // Prefetch more rows to absorb post-filter loss from derived category/action
  const fetchLimit = Math.min(limit * 4, 2000);

  try {
    const articles = await prisma.article.findMany({
      take: fetchLimit,
      orderBy: { publishedAt: "desc" },
      where: {
        ...(minDensity > 0 && { sentiment: { gte: minDensity } }),
        ...(search && {
          OR: [
            { title: { contains: search, mode: "insensitive" } },
            { tickers: { hasSome: [search.toUpperCase()] } },
          ],
        }),
      },
      include: { source: { select: { name: true, tier: true } } },
    });

    type ArticleWithSource = (typeof articles)[number];
    const signals: Signal[] = articles.map((a: ArticleWithSource) => {
      const density =
        a.sentiment !== null
          ? Number(a.sentiment)
          : tierToBaseDensity(a.source.tier);

      return {
        id: a.id,
        time: a.publishedAt.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        headline: a.title,
        source: a.source.name,
        entities: a.tickers,
        density,
        category: deriveCategory(a.title),
        action: density >= SDS_INGEST_THRESHOLD ? "INGEST" : "DISCARD",
      };
    });

    // Post-fetch derived-field filters
    let filtered = signals;
    if (categoryParam) filtered = filtered.filter((s) => s.category === categoryParam);
    if (actionParam) filtered = filtered.filter((s) => s.action === actionParam);

    return NextResponse.json(filtered.slice(0, limit));
  } catch (err) {
    console.error("[api/signals] DB error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@repo/db";
import type { MacroPayload } from "@/lib/macro";
import { computeMacroIntelligence } from "@/lib/macro-engine";

export const dynamic = "force-dynamic";

// Catalog seeded (bun run seed-macro) but no observations ingested yet
// (bun run ingest-macro / POST /jobs/ingest-macro), or the DB is empty.
// Honest empty state — never fabricated numbers.
function emptyPayload(): MacroPayload {
  return {
    regime: "neutral",
    generatedAt: new Date().toISOString(),
    alerts: [],
    indicators: [],
    sectorImpact: [],
    propagationChains: [],
    rateTimeline: [],
  };
}

function normalizeDeltaSign(value: number): 1 | -1 | 0 {
  if (value > 0) return 1;
  if (value < 0) return -1;
  return 0;
}

function toMonthLabel(date: Date): string {
  return date.toLocaleDateString("en-IN", {
    month: "short",
    year: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

export async function GET() {
  try {
    const [indicators, repoRate] = await Promise.all([
      prisma.macroIndicator.findMany({
        orderBy: [{ category: "asc" }, { displayOrder: "asc" }],
        include: {
          observations: {
            orderBy: { observedAt: "desc" },
            take: 1,
          },
        },
      }),
      prisma.macroObservation.findMany({
        where: { indicatorId: "repo_rate" },
        orderBy: { observedAt: "asc" },
        take: 8,
      }),
    ]);

    const hasObservations = indicators.some((i) => i.observations.length > 0);
    if (!hasObservations) {
      return NextResponse.json(emptyPayload());
    }

    // Sector impact / propagation chains / alerts are computed fresh from
    // live observations + the causal knowledge graph — see macro-engine.ts.
    const intelligence = await computeMacroIntelligence(
      indicators.map((i) => ({ id: i.id, label: i.label })),
    );

    const payload: MacroPayload = {
      regime: intelligence.regime,
      generatedAt: new Date().toISOString(),
      alerts: intelligence.alerts,
      indicators: indicators.flatMap((indicator) => {
        const latest = indicator.observations[0];
        if (!latest) return [];

        return {
          id: indicator.id,
          label: indicator.label,
          category: indicator.category as
            | "Monetary Policy"
            | "Forex & Flows"
            | "Commodities"
            | "Equity",
          value: latest.displayValue,
          delta: latest.delta,
          deltaSign: normalizeDeltaSign(latest.deltaSign),
          impactNote: indicator.impactNote,
        };
      }),
      sectorImpact: intelligence.sectorImpact,
      propagationChains: intelligence.propagationChains,
      rateTimeline: repoRate.map((point, index) => ({
        month:
          index === repoRate.length - 1
            ? "Today"
            : toMonthLabel(point.observedAt),
        rate: Number(point.numericValue ?? 0),
        current: index === repoRate.length - 1,
      })),
    };

    return NextResponse.json(payload);
  } catch (err) {
    console.error("[api/macro] DB error:", err);
    return NextResponse.json(emptyPayload());
  }
}

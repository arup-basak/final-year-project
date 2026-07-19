import { NextResponse } from "next/server";
import { prisma } from "@repo/db";
import { MACRO_INDICATORS, PROPAGATION, SECTOR_IMPACT } from "@/lib/mock-data";
import type { MacroPayload, MacroSectorImpactRow } from "@/lib/macro";

export const dynamic = "force-dynamic";

const SECTORS = ["Banking", "FMCG", "Auto", "Paint", "IT", "Metals"] as const;

function fallbackPayload(): MacroPayload {
  return {
    regime: "risk_off",
    generatedAt: new Date().toISOString(),
    alerts: [
      {
        id: "fallback-risk-off",
        title: "Risk-Off Environment Detected",
        severity: "warning",
        summary:
          "Hawkish RBI stance + rising crude oil prices create a dual headwind. FII selling for 3rd consecutive session. System recommends elevated vigilance on rate-sensitive and import-dependent portfolio positions.",
        tickers: ["ASIANPAINT", "MARUTI", "BAJAJFIN", "TATASTEEL"],
      },
    ],
    indicators: MACRO_INDICATORS,
    sectorImpact: SECTOR_IMPACT,
    propagationChains: PROPAGATION.slice(0, 2),
    rateTimeline: [
      { month: "Feb '24", rate: 6.5 },
      { month: "Apr '24", rate: 6.5 },
      { month: "Jun '24", rate: 6.5 },
      { month: "Aug '24", rate: 6.5 },
      { month: "Oct '24", rate: 6.5 },
      { month: "Dec '24", rate: 6.75 },
      { month: "Feb '25", rate: 6.75 },
      { month: "Today", rate: 6.75, current: true },
    ],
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

function buildSectorImpact(
  rows: { factor: string; sector: string; impact: string }[],
) {
  const grouped = new Map<string, MacroSectorImpactRow>();

  for (const row of rows) {
    const existing =
      grouped.get(row.factor) ??
      ({
        factor: row.factor,
        banking: "~",
        fmcg: "~",
        auto: "~",
        paint: "~",
        it: "~",
        metals: "~",
      } satisfies MacroSectorImpactRow);

    const key = row.sector.toLowerCase() as keyof Omit<
      MacroSectorImpactRow,
      "factor"
    >;
    if (SECTORS.some((sector) => sector.toLowerCase() === key)) {
      existing[key] = row.impact;
    }
    grouped.set(row.factor, existing);
  }

  return Array.from(grouped.values());
}

export async function GET() {
  try {
    const [indicators, impactRules, chains, signals, repoRate] =
      await Promise.all([
        prisma.macroIndicator.findMany({
          orderBy: [{ category: "asc" }, { displayOrder: "asc" }],
          include: {
            observations: {
              orderBy: { observedAt: "desc" },
              take: 1,
            },
          },
        }),
        prisma.macroImpactRule.findMany({
          orderBy: [{ factor: "asc" }, { sector: "asc" }],
        }),
        prisma.macroPropagationChain.findMany({
          where: { active: true },
          orderBy: { sortOrder: "asc" },
        }),
        prisma.macroSignal.findMany({
          where: { active: true },
          orderBy: { updatedAt: "desc" },
        }),
        prisma.macroObservation.findMany({
          where: { indicatorId: "repo_rate" },
          orderBy: { observedAt: "asc" },
          take: 8,
        }),
      ]);

    if (!indicators.length || !impactRules.length || !signals.length) {
      return NextResponse.json(fallbackPayload());
    }

    const payload: MacroPayload = {
      regime: signals.some((signal) => /risk-off/i.test(signal.title))
        ? "risk_off"
        : "neutral",
      generatedAt: new Date().toISOString(),
      alerts: signals.map((signal) => ({
        id: signal.id,
        title: signal.title,
        severity: signal.severity,
        summary: signal.summary,
        tickers: signal.tickers,
      })),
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
      sectorImpact: buildSectorImpact(impactRules),
      propagationChains: chains.map((chain, index) => ({
        id: index + 1,
        trigger: chain.trigger,
        severity: chain.severity as "high" | "medium" | "low",
        chain: chain.steps as {
          degree: string;
          node: string;
          impact: string;
        }[],
      })),
      rateTimeline: repoRate.map((point, index) => ({
        month:
          index === repoRate.length - 1
            ? "Today"
            : toMonthLabel(point.observedAt),
        rate: Number(point.numericValue ?? 0),
        current: index === repoRate.length - 1,
      })),
    };

    if (!payload.propagationChains.length)
      payload.propagationChains = PROPAGATION.slice(0, 2);
    if (!payload.rateTimeline.length)
      payload.rateTimeline = fallbackPayload().rateTimeline;

    return NextResponse.json(payload);
  } catch (err) {
    console.error("[api/macro] DB error:", err);
    return NextResponse.json(fallbackPayload());
  }
}

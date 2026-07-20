import { prisma } from "@repo/db";
import type { MacroAlert, MacroSectorImpactRow } from "./macro";
import type { PropagationChain } from "./types";

// ---------------------------------------------------------------------------
// Computes macro alerts, the sector-impact matrix, and propagation chains at
// request time from two real sources: live MacroObservation deltas (from the
// ingest-macro cron) and the curated causal knowledge graph seeded by
// seed-kg.ts (Entity/EntityRelation, kind=causal). Nothing here is stored —
// it's recomputed fresh on every call, so it tracks whatever the market is
// actually doing instead of a static seeded blurb.
// ---------------------------------------------------------------------------

type IndicatorRow = {
  id: string;
  label: string;
};

type Strength = "moderate" | "strong";

type Mover = {
  indicatorId: string;
  label: string;
  moveSign: 1 | -1;
  strength: Strength;
  latestDisplay: string;
  factorLabel: string;
};

const WINDOW_MS = 30 * 60 * 60 * 1000;
const BASELINE_MIN_AGE_MS = 20 * 60 * 60 * 1000;

const FLOW_INDICATORS = new Set(["fii_flows", "dii_flows"]);

// Indicators mapped to their real node in the causal knowledge graph
// (seed-kg.ts). Indicators absent here still produce alerts, just no
// graph-backed sector impact / propagation chain.
const INDICATOR_ENTITY: Record<string, string> = {
  repo_rate: "MACRO_REPO",
  usd_inr: "MACRO_USDINR",
  crude: "Q1175",
  gold: "Q897",
  hrc_steel: "Q11427",
  palm_oil: "Q179630",
};

const SECTOR_COLUMN: Record<string, keyof Omit<MacroSectorImpactRow, "factor">> = {
  SECT_BANKING: "banking",
  SECT_FMCG: "fmcg",
  SECT_AUTO: "auto",
  SECT_PAINTS: "paint",
  SECT_IT: "it",
  SECT_METAL: "metals",
};

const ALERT_TITLES: Record<string, { up: string; down: string }> = {
  repo_rate: { up: "RBI Rate Hike", down: "RBI Rate Cut" },
  crr: { up: "CRR Hike", down: "CRR Cut" },
  usd_inr: { up: "Rupee Weakening", down: "Rupee Strengthening" },
  crude: { up: "Crude Oil Rally", down: "Crude Oil Selloff" },
  gold: { up: "Gold Rally", down: "Gold Selloff" },
  nifty50: { up: "Nifty Rally", down: "Nifty Selloff" },
  nifty_bank: { up: "Bank Nifty Rally", down: "Bank Nifty Selloff" },
  india_vix: { up: "Volatility Spike", down: "Volatility Cooling" },
  fii_flows: { up: "FII Inflows", down: "FII Outflows" },
  dii_flows: { up: "DII Inflows", down: "DII Outflows" },
};

// Indicators with a clear, non-ambiguous read on broad-market risk appetite.
// true = "up" is bad for the market, false = "up" is good for the market.
const MARKET_POLARITY: Record<string, boolean> = {
  repo_rate: true,
  crude: true,
  usd_inr: true,
  india_vix: true,
  fii_flows: false,
  nifty50: false,
  nifty_bank: false,
};

function signOf(direction: "positive" | "negative" | "neutral"): -1 | 0 | 1 {
  return direction === "positive" ? 1 : direction === "negative" ? -1 : 0;
}

function formatDelta(indicatorId: string, diff: number, baselineValue: number): string {
  const sign = diff > 0 ? "+" : diff < 0 ? "" : "";
  switch (indicatorId) {
    case "repo_rate":
    case "crr":
      return `${sign}${Math.round(diff * 100)}bps`;
    case "usd_inr":
      return `${sign}${diff.toFixed(2)}`;
    case "crude":
      return `${sign}${diff.toFixed(1)}`;
    case "india_vix": {
      const pct = baselineValue !== 0 ? (diff / baselineValue) * 100 : 0;
      return `${pct > 0 ? "+" : ""}${pct.toFixed(1)}%`;
    }
    default:
      return `${sign}${Math.round(diff).toLocaleString("en-IN")}`;
  }
}

function classify(
  indicatorId: string,
  diff: number,
  baselineValue: number,
): Strength | null {
  if (indicatorId === "repo_rate" || indicatorId === "crr") {
    return diff !== 0 ? "strong" : null;
  }
  const abs = Math.abs(diff);
  const pct = baselineValue !== 0 ? (abs / Math.abs(baselineValue)) * 100 : 0;
  switch (indicatorId) {
    case "usd_inr":
      return abs >= 0.5 ? "strong" : abs >= 0.25 ? "moderate" : null;
    case "crude":
      return abs >= 4 ? "strong" : abs >= 2 ? "moderate" : null;
    case "gold":
    case "nifty50":
    case "nifty_bank":
      return pct >= 2 ? "strong" : pct >= 1 ? "moderate" : null;
    case "india_vix":
      return pct >= 30 ? "strong" : pct >= 15 ? "moderate" : null;
    default:
      return null;
  }
}

function classifyFlow(numericValue: number): Strength | null {
  const abs = Math.abs(numericValue);
  return abs >= 2500 ? "strong" : abs >= 1000 ? "moderate" : null;
}

async function findMovers(indicators: IndicatorRow[]): Promise<Mover[]> {
  const since = new Date(Date.now() - WINDOW_MS);
  const rows = await prisma.macroObservation.findMany({
    where: { indicatorId: { in: indicators.map((i) => i.id) }, observedAt: { gte: since } },
    orderBy: { observedAt: "asc" },
    select: {
      indicatorId: true,
      numericValue: true,
      displayValue: true,
      observedAt: true,
    },
  });

  const byIndicator = new Map<string, typeof rows>();
  for (const row of rows) {
    const list = byIndicator.get(row.indicatorId) ?? [];
    list.push(row);
    byIndicator.set(row.indicatorId, list);
  }

  const movers: Mover[] = [];

  for (const indicator of indicators) {
    const series = byIndicator.get(indicator.id);
    if (!series || series.length === 0) continue;
    const latest = series[series.length - 1]!;
    if (latest.numericValue === null) continue;
    const latestValue = Number(latest.numericValue);

    if (FLOW_INDICATORS.has(indicator.id)) {
      const strength = classifyFlow(latestValue);
      if (!strength) continue;
      movers.push({
        indicatorId: indicator.id,
        label: indicator.label,
        moveSign: latestValue >= 0 ? 1 : -1,
        strength,
        latestDisplay: latest.displayValue,
        factorLabel: `${indicator.label} ${latest.displayValue}`,
      });
      continue;
    }

    const baselineRow = series.find(
      (r) => latest.observedAt.getTime() - r.observedAt.getTime() >= BASELINE_MIN_AGE_MS,
    );
    if (!baselineRow || baselineRow.numericValue === null) continue;
    const baselineValue = Number(baselineRow.numericValue);
    const diff = latestValue - baselineValue;
    const strength = classify(indicator.id, diff, baselineValue);
    if (!strength || diff === 0) continue;

    movers.push({
      indicatorId: indicator.id,
      label: indicator.label,
      moveSign: diff > 0 ? 1 : -1,
      strength,
      latestDisplay: latest.displayValue,
      factorLabel: `${indicator.label} ${formatDelta(indicator.id, diff, baselineValue)}`,
    });
  }

  return movers;
}

async function getFlowStreak(indicatorId: string): Promise<{ sign: 1 | -1 | 0; streak: number }> {
  const since = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
  const rows = await prisma.macroObservation.findMany({
    where: { indicatorId, observedAt: { gte: since } },
    orderBy: { observedAt: "asc" },
    select: { numericValue: true, observedAt: true },
  });

  const byDate = new Map<string, number>();
  for (const row of rows) {
    if (row.numericValue === null) continue;
    const dateKey = row.observedAt.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    byDate.set(dateKey, Number(row.numericValue));
  }
  const dailyValues = [...byDate.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([, v]) => v);

  let streak = 0;
  let sign: 1 | -1 | 0 = 0;
  for (let i = dailyValues.length - 1; i >= 0; i--) {
    const s = dailyValues[i]! > 0 ? 1 : dailyValues[i]! < 0 ? -1 : 0;
    if (i === dailyValues.length - 1) {
      sign = s;
      streak = s === 0 ? 0 : 1;
      continue;
    }
    if (s === sign && s !== 0) streak++;
    else break;
  }
  return { sign, streak };
}

const ORDINALS = ["1st", "2nd", "3rd", "4th", "5th"];

export async function computeMacroIntelligence(indicators: IndicatorRow[]): Promise<{
  alerts: MacroAlert[];
  sectorImpact: MacroSectorImpactRow[];
  propagationChains: PropagationChain[];
  regime: "risk_on" | "risk_off" | "neutral";
}> {
  const movers = await findMovers(indicators);
  if (movers.length === 0) {
    return { alerts: [], sectorImpact: [], propagationChains: [], regime: "neutral" };
  }

  const [entities, causalEdges, sectorEdges] = await Promise.all([
    prisma.entity.findMany({
      where: { externalId: { in: Object.values(INDICATOR_ENTITY) } },
      select: { id: true, externalId: true },
    }),
    prisma.entityRelation.findMany({
      where: { kind: "causal" },
      include: { to: { select: { id: true, label: true, type: true, aliases: true } } },
    }),
    prisma.entityRelation.findMany({
      where: { kind: "factual", label: "belongs to sector" },
      include: { to: { select: { externalId: true } } },
    }),
  ]);

  const entityByExternalId = new Map(entities.map((e) => [e.externalId, e.id]));
  const adjacency = new Map<string, typeof causalEdges>();
  for (const edge of causalEdges) {
    const list = adjacency.get(edge.fromId) ?? [];
    list.push(edge);
    adjacency.set(edge.fromId, list);
  }
  const companySectorColumn = new Map<string, keyof Omit<MacroSectorImpactRow, "factor">>();
  for (const edge of sectorEdges) {
    const column = edge.to.externalId ? SECTOR_COLUMN[edge.to.externalId] : undefined;
    if (column) companySectorColumn.set(edge.fromId, column);
  }

  const sectorScores = new Map<string, Map<string, number>>(); // factorLabel -> column -> score
  const propagationChains: PropagationChain[] = [];
  const alerts: MacroAlert[] = [];
  let chainIdSeq = 1;

  const rankedMovers = [...movers].sort((a, b) => {
    if (a.strength !== b.strength) return a.strength === "strong" ? -1 : 1;
    return 0;
  });

  for (const mover of rankedMovers) {
    const externalId = INDICATOR_ENTITY[mover.indicatorId];
    const rootId = externalId ? entityByExternalId.get(externalId) : undefined;

    let chainSteps: { degree: string; node: string; impact: string }[] = [];
    let strongestEvidence: string | null = null;
    let tickers: string[] = [];

    if (rootId) {
      // BFS up to 3 hops, ranked by (hop asc, weight desc), deduped by target entity.
      type Candidate = { edge: (typeof causalEdges)[number]; hop: number };
      const best = new Map<string, Candidate>();
      const visited = new Set([rootId]);
      let frontier = [rootId];
      for (let hop = 1; hop <= 3 && frontier.length > 0; hop++) {
        const nextFrontier: string[] = [];
        for (const fromId of frontier) {
          for (const edge of adjacency.get(fromId) ?? []) {
            if (visited.has(edge.toId)) continue;
            nextFrontier.push(edge.toId);
            const existing = best.get(edge.toId);
            if (!existing || Number(edge.weight) > Number(existing.edge.weight)) {
              best.set(edge.toId, { edge, hop });
            }
          }
        }
        for (const id of nextFrontier) visited.add(id);
        frontier = nextFrontier;
      }

      const ranked = [...best.values()].sort(
        (a, b) => a.hop - b.hop || Number(b.edge.weight) - Number(a.edge.weight),
      );

      chainSteps = ranked.slice(0, 3).map((c, i) => {
        const effectiveSign = signOf(c.edge.direction) * mover.moveSign;
        const label = effectiveSign > 0 ? "Tailwind" : effectiveSign < 0 ? "Headwind" : "Mixed";
        return {
          degree: ORDINALS[i] ?? `${i + 1}th`,
          node: c.edge.to.label,
          impact: c.edge.evidence ? `${label}: ${c.edge.evidence}` : label,
        };
      });

      if (ranked[0]) strongestEvidence = `${ranked[0].edge.to.label}: ${ranked[0].edge.evidence ?? ranked[0].edge.label}`;

      // Ticker is always the first alias of a company entity (see seed-kg.ts).
      const seenTickers = new Set<string>();
      tickers = ranked
        .filter((c) => c.hop <= 2 && c.edge.to.type === "company" && c.edge.to.aliases[0])
        .map((c) => c.edge.to.aliases[0]!)
        .filter((ticker) => {
          if (seenTickers.has(ticker)) return false;
          seenTickers.add(ticker);
          return true;
        })
        .slice(0, 4);

      // Sector impact: only direct (hop 1) edges into companies count as the
      // indicator's own sector effect.
      const direct = ranked.filter((c) => c.hop === 1 && c.edge.to.type === "company");
      const scoreByColumn = new Map<string, number>();
      for (const c of direct) {
        const column = companySectorColumn.get(c.edge.toId);
        if (!column) continue;
        const effectiveSign = signOf(c.edge.direction) * mover.moveSign;
        const score = effectiveSign * Number(c.edge.weight);
        const current = scoreByColumn.get(column) ?? 0;
        if (Math.abs(score) > Math.abs(current)) scoreByColumn.set(column, score);
      }
      if (scoreByColumn.size > 0) sectorScores.set(mover.factorLabel, scoreByColumn);

      if (chainSteps.length > 0) {
        propagationChains.push({
          id: chainIdSeq++,
          trigger: `${mover.label} → ${mover.latestDisplay}`,
          severity: mover.strength === "strong" ? "high" : "medium",
          chain: chainSteps,
        });
      }
    }

    let streakNote: string | null = null;
    if (FLOW_INDICATORS.has(mover.indicatorId)) {
      const { sign, streak } = await getFlowStreak(mover.indicatorId);
      if (streak >= 2) {
        streakNote = `Net ${sign > 0 ? "buying" : "selling"} for the ${ORDINALS[streak - 1] ?? `${streak}th`} consecutive session.`;
      }
    }

    alerts.push(buildAlert(mover, strongestEvidence, tickers, streakNote));
  }

  const sectorImpact: MacroSectorImpactRow[] = [...sectorScores.entries()].map(([factor, columns]) => {
    const row: MacroSectorImpactRow = {
      factor,
      banking: "~",
      fmcg: "~",
      auto: "~",
      paint: "~",
      it: "~",
      metals: "~",
    };
    for (const [column, score] of columns) {
      row[column as keyof Omit<MacroSectorImpactRow, "factor">] = bucketSymbol(score);
    }
    return row;
  });

  const regime = computeRegime(movers);

  return {
    alerts: alerts.slice(0, 3),
    sectorImpact,
    propagationChains: propagationChains.sort((a, b) =>
      a.severity === b.severity ? 0 : a.severity === "high" ? -1 : 1,
    ),
    regime,
  };
}

function bucketSymbol(score: number): string {
  const abs = Math.abs(score);
  if (abs < 0.001) return "~";
  const count = abs >= 0.8 ? 3 : abs >= 0.55 ? 2 : 1;
  return (score > 0 ? "+" : "-").repeat(count);
}

function buildAlert(
  mover: Mover,
  evidence: string | null,
  tickers: string[],
  streakNote: string | null,
): MacroAlert {
  const titles = ALERT_TITLES[mover.indicatorId];
  const direction = mover.moveSign === 1 ? "up" : "down";
  const title = titles ? (mover.moveSign === 1 ? titles.up : titles.down) : `${mover.label} ${direction === "up" ? "Up" : "Down"}`;

  let summary = `${mover.label} moved to ${mover.latestDisplay} (${mover.factorLabel.replace(mover.label, "").trim()} over the last day).`;
  if (streakNote) summary += ` ${streakNote}`;
  if (evidence) summary += ` ${evidence}`;

  return {
    id: `${mover.indicatorId}-${direction}`,
    title,
    severity: mover.strength === "strong" ? "critical" : "warning",
    summary,
    tickers,
  };
}

function computeRegime(movers: Mover[]): "risk_on" | "risk_off" | "neutral" {
  let negative = 0;
  let positive = 0;
  for (const mover of movers) {
    const upIsBad = MARKET_POLARITY[mover.indicatorId];
    if (upIsBad === undefined) continue;
    const isBad = mover.moveSign === 1 ? upIsBad : !upIsBad;
    if (isBad) negative++;
    else positive++;
  }
  if (negative >= 2 && negative > positive) return "risk_off";
  if (positive >= 2 && positive > negative) return "risk_on";
  return "neutral";
}

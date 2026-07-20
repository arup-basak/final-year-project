"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  BarChart2,
  BookOpen,
  Briefcase,
  Columns,
  Download,
  ExternalLink,
  Globe2,
  HardDrive,
  Loader2,
  Menu,
  MessageSquare,
  Minus,
  Network,
  Plus,
  Search,
  Send,
  TrendingDown,
  TrendingUp,
  Trash2,
  X,
} from "lucide-react";
import { useTickerDrawer } from "@/contexts/ticker-drawer";
import { EntityRelationshipGraph } from "@/components/entity-relationship-graph";
import { useGraphData } from "@/hooks/use-graph-data";
import type { GraphEdge, GraphNode, PortfolioHolding, ResearchQuery } from "@/lib/types";
import { ExportDialog } from "@/components/research-export-dialog";

// Plain example prompts for the sidebar — illustrative suggestions, not
// fabricated results (real answers always come from the research backend).
const EXAMPLE_QUERIES: string[] = [
  "If Crude Oil hits $90/barrel, which Indian paint company loses the most margin?",
  "What happens to banking NIMs if RBI hikes rates by a cumulative 50bps?",
  "Which Indian companies benefit most from USD/INR depreciation to 85?",
];

type PortfolioResponse = {
  connected: boolean;
  holdings: PortfolioHolding[];
};

async function fetchPortfolio(): Promise<PortfolioResponse> {
  const res = await fetch("/api/portfolio");
  if (!res.ok) return { connected: false, holdings: [] };
  return res.json() as Promise<PortfolioResponse>;
}

// ── Types ──────────────────────────────────────────────────────────────────────

type ConversationEntry = {
  id: string;
  query: string;
  timestamp: Date;
  result: ResearchQuery;
};

type QueryPayload = {
  query: string;
  history?: Array<{ query: string; summary: string }>;
};

type ThesisAlignment = "reinforces" | "contradicts" | "watch" | "neutral";

// ── API ────────────────────────────────────────────────────────────────────────

async function fetchResearch(payload: QueryPayload): Promise<ResearchQuery> {
  const res = await fetch("http://localhost:3002/research/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? `Server error ${res.status}`);
  }
  return res.json() as Promise<ResearchQuery>;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

const STORAGE_KEY = "marketmind.research.workspace.v1";
const LEGACY_STORAGE_KEY = "research_history";

type StoredConversationEntry = Omit<ConversationEntry, "timestamp"> & {
  timestamp: string;
};

type StoredWorkspace = {
  version: 1;
  conversations: StoredConversationEntry[];
  activeId: string | null;
  compareId: string | null;
  draft: string;
};

type ResearchWorkspace = Omit<StoredWorkspace, "conversations"> & {
  conversations: ConversationEntry[];
};

const EMPTY_WORKSPACE: ResearchWorkspace = {
  version: 1,
  conversations: [],
  activeId: null,
  compareId: null,
  draft: "",
};

function restoreConversations(value: unknown): ConversationEntry[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((candidate) => {
    if (!candidate || typeof candidate !== "object") return [];
    const entry = candidate as Partial<StoredConversationEntry>;
    if (
      typeof entry.id !== "string" ||
      typeof entry.query !== "string" ||
      !entry.result ||
      typeof entry.result !== "object"
    ) {
      return [];
    }

    const timestamp = new Date(entry.timestamp ?? "");
    const result = entry.result as ResearchQuery;

    return [
      {
        id: entry.id,
        query: entry.query,
        timestamp: Number.isNaN(timestamp.getTime()) ? new Date() : timestamp,
        result: {
          ...result,
          query: typeof result.query === "string" ? result.query : entry.query,
          queryType: result.queryType ?? "domestic",
          chain: Array.isArray(result.chain) ? result.chain : [],
          affectedTickers: Array.isArray(result.affectedTickers) ? result.affectedTickers : [],
          sources: Array.isArray(result.sources) ? result.sources : [],
          relatedQueries: Array.isArray(result.relatedQueries) ? result.relatedQueries : [],
          globalMarkets: Array.isArray(result.globalMarkets) ? result.globalMarkets : [],
        },
      },
    ];
  });
}

function loadWorkspace(): ResearchWorkspace {
  if (typeof window === "undefined") return EMPTY_WORKSPACE;

  try {
    const current = localStorage.getItem(STORAGE_KEY);
    if (current) {
      const parsed = JSON.parse(current) as Partial<StoredWorkspace>;
      const conversations = restoreConversations(parsed.conversations);
      const ids = new Set(conversations.map((entry) => entry.id));
      return {
        version: 1,
        conversations,
        activeId:
          typeof parsed.activeId === "string" && ids.has(parsed.activeId)
            ? parsed.activeId
            : (conversations.at(-1)?.id ?? null),
        compareId: typeof parsed.compareId === "string" && ids.has(parsed.compareId) ? parsed.compareId : null,
        draft: typeof parsed.draft === "string" ? parsed.draft : "",
      };
    }

    // Migrate the original array-only format without dropping any saved result.
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const conversations = restoreConversations(JSON.parse(legacy));
      return {
        ...EMPTY_WORKSPACE,
        conversations,
        activeId: conversations.at(-1)?.id ?? null,
      };
    }
  } catch {
    // A corrupt local value should not prevent the research page from loading.
  }

  return EMPTY_WORKSPACE;
}

function saveWorkspace(workspace: ResearchWorkspace) {
  const stored: StoredWorkspace = {
    ...workspace,
    conversations: workspace.conversations.map((entry) => ({
      ...entry,
      timestamp: entry.timestamp.toISOString(),
    })),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  localStorage.removeItem(LEGACY_STORAGE_KEY);
}

function formatHistoryTimestamp(timestamp: Date) {
  const today = new Date();
  const isToday = timestamp.toDateString() === today.toDateString();
  return isToday
    ? timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : timestamp.toLocaleDateString([], {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

function parseMagnitudeMax(magnitude: string): number {
  const nums = magnitude.match(/-?\d+(\.\d+)?/g);
  if (!nums) return 5;
  return Math.max(...nums.map((n) => Math.abs(parseFloat(n))));
}

function getThesisAlignment(
  direction: "up" | "down" | "neutral",
  status: "intact" | "at-risk" | "broken",
): ThesisAlignment {
  if (direction === "down" && status === "intact") return "watch";
  if (direction === "down" && (status === "at-risk" || status === "broken")) return "contradicts";
  if (direction === "up" && (status === "intact" || status === "at-risk")) return "reinforces";
  return "neutral";
}

function extractSubgraph(
  chain: ResearchQuery["chain"],
  graphNodes: GraphNode[],
  graphEdges: GraphEdge[],
): {
  nodes: GraphNode[];
  edges: GraphEdge[];
} {
  const entityWords = chain.flatMap((s) =>
    s.entity
      .toLowerCase()
      .split(/[\s,/(]+/)
      .filter((w) => w.length > 3),
  );
  const matched = graphNodes.filter((n) => entityWords.some((w) => n.label.toLowerCase().includes(w)));
  const ids = new Set(matched.map((n) => n.id));
  const edges = graphEdges.filter((e) => ids.has(e.from) && ids.has(e.to));
  return { nodes: matched, edges };
}

// ── Style maps ────────────────────────────────────────────────────────────────

const DEGREE_STYLES: Record<string, string> = {
  Trigger: "border-destructive/60 bg-destructive/15 text-destructive",
  "1st Degree": "border-amber-500/60 bg-amber-500/15 text-amber-400",
  "2nd Degree": "border-blue-500/50 bg-blue-500/10 text-blue-400",
  "3rd Degree": "border-border bg-muted/30 text-muted-foreground",
};

const ALIGNMENT_STYLES: Record<ThesisAlignment, string> = {
  reinforces: "border-success/40 bg-success/10 text-success",
  contradicts: "border-destructive/40 bg-destructive/10 text-destructive",
  watch: "border-amber-500/40 bg-amber-500/10 text-amber-400",
  neutral: "border-border bg-muted/20 text-muted-foreground",
};

const EXPOSURE_STYLES: Record<"high" | "medium" | "low", string> = {
  high: "border-destructive/40 bg-destructive/10 text-destructive",
  medium: "border-amber-500/40 bg-amber-500/10 text-amber-400",
  low: "border-blue-500/40 bg-blue-500/10 text-blue-400",
};

const WIDGET_ANIM = "animate-in fade-in-0 slide-in-from-bottom-2 duration-500 ease-out";

// ── Confidence Gauge ───────────────────────────────────────────────────────────

function ConfidenceGauge({ value }: { value: number }) {
  const pct = value * 100;
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const targetDash = (pct / 100) * circumference;
  const [animatedDash, setAnimatedDash] = useState(0);
  const colorClass = pct >= 85 ? "stroke-success" : pct >= 60 ? "stroke-amber-400" : "stroke-destructive";
  const textClass = pct >= 85 ? "text-success" : pct >= 60 ? "text-amber-400" : "text-destructive";

  useEffect(() => {
    const raf = requestAnimationFrame(() => setAnimatedDash(targetDash));
    return () => cancelAnimationFrame(raf);
  }, [targetDash]);

  return (
    <div className="relative w-16 h-16 sm:w-20 sm:h-20 shrink-0">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 72 72">
        <circle cx="36" cy="36" r={radius} fill="none" className="stroke-muted/30" strokeWidth="5" />
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          className={colorClass}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - animatedDash}
          style={{
            transition: "stroke-dashoffset 0.8s cubic-bezier(0.34,1.3,0.64,1)",
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`font-mono font-bold text-sm leading-none ${textClass}`}>{pct.toFixed(0)}%</span>
        <span className="text-[10px] text-muted-foreground mt-0.5">conf.</span>
      </div>
    </div>
  );
}

// ── Result Panel ───────────────────────────────────────────────────────────────

type WidgetId =
  | "india-exposure"
  | "summary"
  | "global-markets"
  | "chain"
  | "tickers"
  | "portfolio"
  | "graph"
  | "sources"
  | "followups";

function ResultPanel({
  result,
  label,
  onFollowUp,
  isPending,
}: {
  result: ResearchQuery;
  label?: string;
  onFollowUp: (q: string) => void;
  isPending?: boolean;
}) {
  const { openTicker } = useTickerDrawer();
  const isIntl = result.queryType === "international";
  const { data: graphData } = useGraphData();
  const { data: portfolio } = useQuery({
    queryKey: ["portfolio"],
    queryFn: fetchPortfolio,
    staleTime: 1000 * 60,
  });
  const holdings = portfolio?.holdings ?? [];
  const subgraph = extractSubgraph(result.chain, graphData?.nodes ?? [], graphData?.edges ?? []);

  const heldTickers = result.affectedTickers
    .map((t) => ({
      ticker: t,
      holding: holdings.find((p) => p.ticker === t.ticker && p.status !== undefined),
    }))
    .filter(
      (
        x,
      ): x is {
        ticker: (typeof result.affectedTickers)[number];
        holding: PortfolioHolding & { status: NonNullable<PortfolioHolding["status"]> };
      } => x.holding !== undefined,
    );

  const show: Record<WidgetId, boolean> = {
    "india-exposure": isIntl && !!result.indiaExposure,
    summary: true,
    "global-markets": isIntl && result.globalMarkets.length > 0,
    chain: result.chain.length > 0,
    tickers: result.affectedTickers.length > 0,
    portfolio: heldTickers.length > 0,
    graph: subgraph.nodes.length >= 2,
    sources: result.sources.length > 0,
    followups: result.relatedQueries.length > 0,
  };

  const widgetOrder: WidgetId[] = isIntl
    ? ["india-exposure", "summary", "global-markets", "chain", "tickers", "portfolio", "graph", "sources", "followups"]
    : ["summary", "chain", "tickers", "portfolio", "graph", "sources", "followups"];

  function renderWidget(id: WidgetId, idx: number): React.ReactNode {
    if (!show[id]) return null;

    switch (id) {
      case "india-exposure": {
        const exp = result.indiaExposure!;
        const style = EXPOSURE_STYLES[exp.level];
        return (
          <div
            key="india-exposure"
            className={`rounded-xl border p-4 flex items-start gap-3 ${style} ${WIDGET_ANIM}`}
            style={{ animationDelay: `${idx * 65}ms` }}
          >
            <Globe2 className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="text-xs font-mono uppercase tracking-widest opacity-70">India Exposure</span>
                <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded-full border ${style}`}>
                  {exp.level}
                </span>
              </div>
              <p className="text-xs leading-relaxed">{exp.mechanism}</p>
            </div>
          </div>
        );
      }

      case "summary":
        return (
          <div
            key="summary"
            className={`rounded-xl border border-success/20 bg-success/5 p-4 sm:p-5 ${WIDGET_ANIM}`}
            style={{ animationDelay: `${idx * 65}ms` }}
          >
            {label && (
              <span
                className={`text-xs font-mono px-2 py-0.5 rounded-full border mb-3 inline-block ${
                  label === "Primary"
                    ? "border-success/30 bg-success/10 text-success"
                    : "border-blue-500/30 bg-blue-500/10 text-blue-400"
                }`}
              >
                {label}
              </span>
            )}
            <div className="flex items-start gap-3 sm:gap-4">
              <ConfidenceGauge value={result.confidence} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
                    Primary Entity
                  </span>
                  <span className="text-xs font-semibold text-foreground bg-muted/30 px-2 py-0.5 rounded-md border border-border">
                    {result.primaryEntity}
                  </span>
                  {isIntl && (
                    <span className="text-xs px-2 py-0.5 rounded-full border border-blue-500/30 bg-blue-500/10 text-blue-400 font-mono">
                      international
                    </span>
                  )}
                </div>
                <p className="text-sm text-foreground leading-relaxed">{result.summary}</p>
              </div>
            </div>
          </div>
        );

      case "global-markets":
        return (
          <div
            key="global-markets"
            className={`rounded-xl border border-border bg-card/40 p-4 sm:p-5 ${WIDGET_ANIM}`}
            style={{ animationDelay: `${idx * 65}ms` }}
          >
            <h3 className="font-semibold text-sm text-foreground mb-3 flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-muted-foreground" />
              Global Market Impact
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {result.globalMarkets.map((m, i) => (
                <div key={i} className="rounded-lg border border-border bg-muted/10 px-3 py-2.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-foreground">{m.market}</span>
                    <div className="flex items-center gap-1.5">
                      {m.direction === "up" ? (
                        <TrendingUp className="w-3.5 h-3.5 text-success" />
                      ) : m.direction === "down" ? (
                        <TrendingDown className="w-3.5 h-3.5 text-destructive" />
                      ) : (
                        <Minus className="w-3.5 h-3.5 text-muted-foreground" />
                      )}
                      <span
                        className={`text-xs font-mono font-semibold ${
                          m.direction === "up"
                            ? "text-success"
                            : m.direction === "down"
                              ? "text-destructive"
                              : "text-muted-foreground"
                        }`}
                      >
                        {m.magnitude}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground leading-snug">{m.mechanism}</p>
                </div>
              ))}
            </div>
          </div>
        );

      case "chain":
        return (
          <div
            key="chain"
            className={`rounded-xl border border-border bg-card/40 p-4 sm:p-5 ${WIDGET_ANIM}`}
            style={{ animationDelay: `${idx * 65}ms` }}
          >
            <h3 className="font-semibold text-sm text-foreground mb-4">
              {isIntl ? "India Transmission Chain" : "Causal Propagation Chain"}
            </h3>
            <div>
              {result.chain.map((step, i) => {
                const styleClass = DEGREE_STYLES[step.degree] ?? DEGREE_STYLES["3rd Degree"]!;
                return (
                  <div
                    key={i}
                    className="flex gap-3 animate-in fade-in-0 slide-in-from-left-2 duration-400"
                    style={{ animationDelay: `${idx * 65 + 80 + i * 70}ms` }}
                  >
                    <div className="flex flex-col items-center shrink-0">
                      <div
                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center text-xs font-mono font-bold ${styleClass}`}
                      >
                        {i + 1}
                      </div>
                      {i < result.chain.length - 1 && (
                        <div className="w-px bg-gradient-to-b from-border to-transparent min-h-5 my-1 flex-1" />
                      )}
                    </div>
                    <div className="pb-4 flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className={`text-xs font-mono px-2 py-0.5 rounded-full border ${styleClass}`}>
                          {step.degree}
                        </span>
                        <span className="font-semibold text-sm text-foreground">{step.entity}</span>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">{step.impact}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );

      case "tickers":
        return (
          <div
            key="tickers"
            className={`rounded-xl border border-border bg-card/40 p-4 sm:p-5 ${WIDGET_ANIM}`}
            style={{ animationDelay: `${idx * 65}ms` }}
          >
            <h3 className="font-semibold text-sm text-foreground mb-4">Affected Stocks · Estimated Impact</h3>
            <div className="space-y-3">
              {result.affectedTickers.map((t, tickerIdx) => {
                const holding = holdings.find((p) => p.ticker === t.ticker && p.status !== undefined);
                return (
                  <button
                    key={t.ticker}
                    type="button"
                    onClick={() => openTicker(t.ticker)}
                    className="w-full flex items-center gap-2 sm:gap-3 group rounded-lg px-2 py-1.5 -mx-2 hover:bg-muted/20 transition-colors text-left animate-in fade-in-0 slide-in-from-bottom-1 duration-350"
                    style={{
                      animationDelay: `${idx * 65 + 80 + tickerIdx * 55}ms`,
                    }}
                  >
                    <div className="flex items-center gap-1.5 w-28 sm:w-44 shrink-0 flex-wrap">
                      <span className="font-mono font-bold text-sm text-foreground group-hover:text-success transition-colors">
                        {t.ticker}
                      </span>
                      {t.direction === "up" ? (
                        <TrendingUp className="w-3.5 h-3.5 text-success" />
                      ) : t.direction === "down" ? (
                        <TrendingDown className="w-3.5 h-3.5 text-destructive" />
                      ) : (
                        <Minus className="w-3.5 h-3.5 text-muted-foreground" />
                      )}
                      {holding && (
                        <span
                          className={`text-xs px-1.5 py-0.5 rounded border font-mono ${
                            holding.status === "intact"
                              ? "border-success/40 bg-success/10 text-success"
                              : holding.status === "at-risk"
                                ? "border-amber-500/40 bg-amber-500/10 text-amber-400"
                                : "border-destructive/40 bg-destructive/10 text-destructive"
                          }`}
                        >
                          held
                        </span>
                      )}
                    </div>
                    <div className="flex-1 h-6 bg-muted/20 rounded-full overflow-hidden min-w-0">
                      <div
                        className={`h-full rounded-full flex items-center justify-end pr-2 text-xs font-mono font-semibold overflow-hidden animate-[bar-grow_0.6s_ease-out_both] origin-left ${
                          t.direction === "up"
                            ? "bg-success/25 text-success"
                            : t.direction === "down"
                              ? "bg-destructive/25 text-destructive"
                              : "bg-muted/40 text-muted-foreground"
                        }`}
                        style={{
                          width: `${Math.min(100, parseMagnitudeMax(t.magnitude) * 7)}%`,
                          minWidth: "3rem",
                          animationDelay: `${idx * 65 + 120 + tickerIdx * 55}ms`,
                        }}
                      >
                        {t.magnitude}
                      </div>
                    </div>
                    <BarChart2 className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-60 transition-opacity shrink-0" />
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              * Estimated price movement range based on historical factor sensitivity. Not financial advice.
            </p>
          </div>
        );

      case "portfolio":
        return (
          <div
            key="portfolio"
            className={`rounded-xl border border-border bg-card/40 p-4 sm:p-5 ${WIDGET_ANIM}`}
            style={{ animationDelay: `${idx * 65}ms` }}
          >
            <h3 className="font-semibold text-sm text-foreground mb-3 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-muted-foreground" />
              Portfolio Impact ·{" "}
              <span className="font-normal text-muted-foreground">
                {heldTickers.length} holding
                {heldTickers.length !== 1 ? "s" : ""} affected
              </span>
            </h3>
            <div className="space-y-3">
              {heldTickers.map(({ ticker: t, holding }, holdingIdx) => {
                const alignment = getThesisAlignment(t.direction, holding.status);
                return (
                  <button
                    key={t.ticker}
                    type="button"
                    onClick={() => openTicker(t.ticker)}
                    className={`w-full rounded-lg border p-3 text-left group hover:brightness-110 transition-all animate-in fade-in-0 slide-in-from-bottom-1 duration-350 ${ALIGNMENT_STYLES[alignment]}`}
                    style={{
                      animationDelay: `${idx * 65 + 80 + holdingIdx * 70}ms`,
                    }}
                  >
                    <div className="flex items-start justify-between mb-1.5 gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm">{t.ticker}</span>
                        <span className="text-xs opacity-70">{holding.name}</span>
                        <BarChart2 className="w-3 h-3 opacity-0 group-hover:opacity-60 transition-opacity" />
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-xs font-mono font-semibold ${
                            t.direction === "up"
                              ? "text-success"
                              : t.direction === "down"
                                ? "text-destructive"
                                : "text-muted-foreground"
                          }`}
                        >
                          {t.magnitude}
                        </span>
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full border capitalize ${ALIGNMENT_STYLES[alignment]}`}
                        >
                          {alignment}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs opacity-75 leading-relaxed">{holding.statusReason}</p>
                  </button>
                );
              })}
            </div>
          </div>
        );

      case "graph":
        return (
          <div
            key="graph"
            className={`rounded-xl border border-border bg-card/40 p-4 sm:p-5 ${WIDGET_ANIM}`}
            style={{ animationDelay: `${idx * 65}ms` }}
          >
            <h3 className="font-semibold text-sm text-foreground mb-1 flex items-center gap-2 flex-wrap">
              <Network className="w-4 h-4 text-muted-foreground" />
              Knowledge Graph · Matched Entities
              <span className="ml-auto text-xs font-normal text-muted-foreground font-mono">
                {subgraph.nodes.length} nodes · {subgraph.edges.length} edges
              </span>
            </h3>
            <p className="text-xs text-muted-foreground mb-3">
              Entities from this analysis matched against the knowledge graph.
            </p>
            <div className="rounded-lg overflow-hidden border border-border/50">
              <EntityRelationshipGraph
                filteredNodes={subgraph.nodes}
                filteredEdges={subgraph.edges}
                selectedNodeId={null}
                neighborIds={new Set()}
                physicsEnabled={false}
                onNodeClick={() => {}}
                onStabilized={() => {}}
                height={220}
              />
            </div>
            <a
              href="/knowledge-graph"
              className="mt-2 text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors w-fit"
            >
              <Network className="w-3 h-3" />
              View full knowledge graph
            </a>
          </div>
        );

      case "sources":
        return (
          <div
            key="sources"
            className={`rounded-xl border border-border bg-card/40 p-4 sm:p-5 ${WIDGET_ANIM}`}
            style={{ animationDelay: `${idx * 65}ms` }}
          >
            <h3 className="font-semibold text-sm text-foreground mb-3 flex items-center gap-2">
              <ExternalLink className="w-4 h-4 text-muted-foreground" />
              Grounding Sources
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {result.sources.map((src, i) => {
                let domain = src.uri;
                try {
                  domain = new URL(src.uri).hostname.replace(/^www\./, "");
                } catch {
                  // keep raw uri
                }
                return (
                  <a
                    key={i}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      // Force a fresh tab every click — some browsers reuse an
                      // existing tab for a repeated target="_blank" + href pair.
                      // Leave modified clicks (middle-click, ctrl/cmd+click) to
                      // native anchor behavior so background-tab UX still works.
                      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                      e.preventDefault();
                      window.open(src.uri, `_blank_${Date.now()}_${i}`, "noopener,noreferrer");
                    }}
                    className="flex items-start gap-3 px-3 py-2.5 rounded-lg border border-border bg-muted/10 hover:bg-muted/20 hover:border-success/20 transition-colors group animate-in fade-in-0 slide-in-from-bottom-1 duration-350"
                    style={{ animationDelay: `${idx * 65 + 80 + i * 60}ms` }}
                  >
                    <div className="w-7 h-7 rounded-md bg-muted/30 border border-border flex items-center justify-center shrink-0 text-xs font-mono text-muted-foreground">
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground leading-snug line-clamp-2 group-hover:text-success transition-colors">
                        {src.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5 font-mono truncate">{domain}</p>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        );

      case "followups":
        return (
          <div
            key="followups"
            className={`rounded-xl border border-border bg-card/40 p-4 sm:p-5 ${WIDGET_ANIM}`}
            style={{ animationDelay: `${idx * 65}ms` }}
          >
            <h3 className="font-semibold text-sm text-foreground mb-3 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-muted-foreground" />
              Follow-up Questions
            </h3>
            <div className="flex flex-wrap gap-2">
              {result.relatedQueries.map((q, i) => (
                <button
                  key={i}
                  onClick={() => onFollowUp(q)}
                  disabled={isPending}
                  className="text-xs px-3 py-2 rounded-lg border border-border bg-muted/20 text-muted-foreground hover:border-success/30 hover:text-foreground hover:bg-muted/30 transition-colors text-left disabled:opacity-40 animate-in fade-in-0 zoom-in-95 duration-300"
                  style={{ animationDelay: `${idx * 65 + 80 + i * 50}ms` }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        );
    }
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex items-start gap-3 px-1 animate-in fade-in-0 slide-in-from-top-1 duration-300">
        <div className="w-6 h-6 rounded-full bg-muted/30 border border-border flex items-center justify-center shrink-0 mt-0.5">
          <Search className="w-3 h-3 text-muted-foreground" />
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed italic">&ldquo;{result.query}&rdquo;</p>
      </div>
      {widgetOrder.map((id, widgetIdx) => renderWidget(id, widgetIdx))}
    </div>
  );
}

// ── Research Sidebar Content ───────────────────────────────────────────────────

function ResearchSidebar({
  conversations,
  activeId,
  compareId,
  isPending,
  storageError,
  onSetActive,
  onToggleCompare,
  onStartNew,
  onDeleteEntry,
  onClearHistory,
  onSubmitQuery,
  onClose,
}: {
  conversations: ConversationEntry[];
  activeId: string | null;
  compareId: string | null;
  isPending: boolean;
  storageError: string | null;
  onSetActive: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onStartNew: () => void;
  onDeleteEntry: (id: string) => void;
  onClearHistory: () => void;
  onSubmitQuery: (q: string) => void;
  onClose?: () => void;
}) {
  return (
    <>
      <div className="px-4 pt-5 pb-3 border-b border-border shrink-0 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-foreground">Research Terminal</p>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">Causal inference · Indian markets</p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="px-3 pt-3 shrink-0">
        <button
          onClick={onStartNew}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm bg-success/10 text-success border border-success/20 hover:bg-success/20 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          New Research
        </button>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 px-3 py-3 space-y-4">
        {conversations.length > 0 && (
          <div>
            <div className="flex items-center justify-between gap-2 px-1 mb-2">
              <p className="text-xs text-muted-foreground uppercase tracking-widest flex items-center gap-1.5">
                <HardDrive className="w-3 h-3" />
                Local History
              </p>
              <button
                type="button"
                onClick={onClearHistory}
                title="Clear all local history"
                aria-label="Clear all local history"
                className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
            <div className="space-y-1">
              {[...conversations].reverse().map((conv) => (
                <div key={conv.id} className="group flex items-start gap-1">
                  <button
                    onClick={() => {
                      onSetActive(conv.id);
                      onClose?.();
                    }}
                    className={`flex-1 text-left px-3 py-2.5 rounded-lg text-xs transition-colors min-w-0 ${
                      activeId === conv.id
                        ? "bg-success/10 text-success border border-success/20"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent border border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-0.5">
                      {conv.result.queryType === "international" && (
                        <Globe2 className="w-3 h-3 shrink-0 text-blue-400" />
                      )}
                      <p className="font-medium leading-snug line-clamp-2">{conv.query}</p>
                    </div>
                    <p className="opacity-50 font-mono">{formatHistoryTimestamp(conv.timestamp)}</p>
                  </button>
                  <div className="shrink-0 mt-0.5 flex flex-col gap-0.5">
                    <button
                      onClick={() => onToggleCompare(conv.id)}
                      disabled={conv.id === activeId}
                      title={compareId === conv.id ? "Remove comparison" : "Compare"}
                      aria-label={compareId === conv.id ? "Remove comparison" : "Compare analysis"}
                      className={`p-1.5 rounded-md transition-colors disabled:opacity-20 disabled:cursor-not-allowed ${
                        compareId === conv.id
                          ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                          : "text-muted-foreground hover:text-foreground hover:bg-accent border border-transparent"
                      }`}
                    >
                      <Columns className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(conv.id)}
                      title="Delete from local history"
                      aria-label={`Delete ${conv.query} from local history`}
                      className="p-1.5 rounded-md text-muted-foreground opacity-60 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 hover:text-destructive hover:bg-destructive/10 transition-all"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <p
              className={`text-[10px] mt-2 px-1 flex items-center gap-1.5 ${
                storageError ? "text-destructive" : "text-muted-foreground"
              }`}
            >
              <HardDrive className="w-3 h-3 shrink-0" />
              {storageError ?? "Full analyses are stored only in this browser."}
            </p>
          </div>
        )}

        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-widest px-1 mb-2 flex items-center gap-1.5">
            <BookOpen className="w-3 h-3" />
            Example Queries
          </p>
          <div className="space-y-1">
            {EXAMPLE_QUERIES.map((q) => (
              <button
                key={q}
                onClick={() => {
                  onSubmitQuery(q);
                  onClose?.();
                }}
                disabled={isPending}
                className="w-full text-left px-3 py-2.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-accent transition-colors border border-transparent hover:border-border disabled:opacity-40"
              >
                <p className="leading-snug line-clamp-2">{q}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────

export default function ResearchPage() {
  const [conversations, setConversations] = useState<ConversationEntry[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [compareId, setCompareId] = useState<string | null>(null);
  const [searchText, setSearchText] = useState("");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [hasLoadedWorkspace, setHasLoadedWorkspace] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    const workspace = loadWorkspace();
    setConversations(workspace.conversations);
    setActiveId(workspace.activeId);
    setCompareId(workspace.compareId);
    setSearchText(workspace.draft);
    setHasLoadedWorkspace(true);

    function handleStorage(event: StorageEvent) {
      if (event.key !== STORAGE_KEY && event.key !== LEGACY_STORAGE_KEY) return;
      const updated = loadWorkspace();
      setConversations(updated.conversations);
      setActiveId(updated.activeId);
      setCompareId(updated.compareId);
      setSearchText(updated.draft);
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  useEffect(() => {
    if (!hasLoadedWorkspace) return;

    try {
      saveWorkspace({
        version: 1,
        conversations,
        activeId,
        compareId,
        draft: searchText,
      });
      setStorageError(null);
    } catch {
      setStorageError("Local storage is full. Delete older analyses to continue saving.");
    }
  }, [activeId, compareId, conversations, hasLoadedWorkspace, searchText]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const handler = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileSidebarOpen(false);
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const activeResult = conversations.find((c) => c.id === activeId)?.result ?? null;
  const compareResult = compareId ? (conversations.find((c) => c.id === compareId)?.result ?? null) : null;
  const isComparing = activeResult !== null && compareResult !== null;

  function buildHistory() {
    if (!activeId) return [];
    const activeIndex = conversations.findIndex((entry) => entry.id === activeId);
    if (activeIndex < 0) return [];

    return conversations
      .slice(Math.max(0, activeIndex - 2), activeIndex + 1)
      .map((entry) => ({ query: entry.query, summary: entry.result.summary }));
  }

  const historyContextCount = buildHistory().length;

  const mutation = useMutation({
    mutationFn: fetchResearch,
    onSuccess: (result) => {
      const entry: ConversationEntry = {
        id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
        query: result.query,
        timestamp: new Date(),
        result,
      };
      setConversations((prev) => [...prev, entry]);
      setActiveId(entry.id);
      setCompareId(null);
      setSearchText("");
    },
  });

  function submitQuery(query: string) {
    const q = query.trim();
    if (q.length < 10) return;
    const history = buildHistory();
    mutation.mutate({
      query: q,
      history: history.length > 0 ? history : undefined,
    });
  }

  function handleSetActive(id: string) {
    setActiveId(id);
    if (compareId === id) setCompareId(null);
  }

  function handleToggleCompare(id: string) {
    if (id === activeId) return;
    setCompareId((prev) => (prev === id ? null : id));
  }

  function startNewResearch() {
    setActiveId(null);
    setCompareId(null);
    setSearchText("");
    mutation.reset();
  }

  function deleteConversation(id: string) {
    const remaining = conversations.filter((entry) => entry.id !== id);
    setConversations(remaining);
    if (activeId === id) setActiveId(remaining.at(-1)?.id ?? null);
    if (compareId === id) setCompareId(null);
  }

  function clearHistory() {
    if (!window.confirm("Clear all locally saved research history? This cannot be undone.")) return;
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    setConversations([]);
    setActiveId(null);
    setCompareId(null);
    setShowExportDialog(false);
    mutation.reset();
  }

  return (
    <div className="flex h-full overflow-hidden">
      {/* ── Mobile Backdrop ───────────────────────────────────────────────── */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-background/70 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* ── Research Sidebar ─────────────────────────────────────────────── */}
      <aside
        className={[
          "fixed inset-y-0 left-0 z-40 w-72 flex flex-col bg-card/95 border-r border-border",
          "transform transition-transform duration-200 ease-in-out",
          "lg:static lg:w-64 lg:z-auto lg:bg-card/20 lg:transition-none",
          mobileSidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full lg:translate-x-0",
        ].join(" ")}
      >
        <ResearchSidebar
          conversations={conversations}
          activeId={activeId}
          compareId={compareId}
          isPending={mutation.isPending}
          storageError={storageError}
          onSetActive={handleSetActive}
          onToggleCompare={handleToggleCompare}
          onStartNew={startNewResearch}
          onDeleteEntry={deleteConversation}
          onClearHistory={clearHistory}
          onSubmitQuery={submitQuery}
          onClose={() => setMobileSidebarOpen(false)}
        />
      </aside>

      {/* ── Main Area ────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Header */}
        <div className="shrink-0 border-b border-border px-4 sm:px-6 py-3.5 bg-background/80 backdrop-blur-sm flex items-center gap-3">
          <button
            onClick={() => setMobileSidebarOpen(true)}
            className="lg:hidden p-1.5 -ml-0.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            aria-label="Open research sidebar"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-sm text-foreground">Research</h1>
            <p className="text-xs text-muted-foreground hidden sm:block">
              Causal inference · 3rd-degree propagation · Google-grounded
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {isComparing && (
              <button
                onClick={() => setCompareId(null)}
                className="text-xs px-2 sm:px-2.5 py-1.5 rounded-lg bg-blue-500/15 text-blue-400 border border-blue-500/20 hover:bg-blue-500/25 transition-colors flex items-center gap-1.5"
              >
                <X className="w-3 h-3" />
                <span className="hidden sm:inline">Exit Comparison</span>
                <span className="sm:hidden">Exit</span>
              </button>
            )}
            {activeResult && (
              <button
                onClick={() => setShowExportDialog(true)}
                title="Export research"
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent border border-transparent hover:border-border transition-colors flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline text-xs">Export</span>
              </button>
            )}
            {conversations.length > 0 && (
              <span className="text-xs text-muted-foreground font-mono hidden sm:inline">
                {conversations.length} {conversations.length === 1 ? "query" : "queries"}
              </span>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto min-h-0 px-4 sm:px-6 py-4 sm:py-5">
          {/* Loading skeleton */}
          {mutation.isPending && (
            <div className="space-y-4 animate-pulse animate-in fade-in-0 duration-300 max-w-3xl mx-auto">
              <div className="rounded-xl border border-border bg-card/40 h-16" />
              <div className="rounded-xl border border-border bg-card/40 h-28" />
              <div className="rounded-xl border border-border bg-card/40 h-56" />
              <div className="rounded-xl border border-border bg-card/40 h-44" />
            </div>
          )}

          {/* Error */}
          {mutation.isError && !mutation.isPending && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 sm:p-5 flex items-start gap-3 max-w-3xl mx-auto animate-in fade-in-0 slide-in-from-top-2 duration-300">
              <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-foreground">Analysis failed</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {mutation.error instanceof Error ? mutation.error.message : "Unknown error"}
                </p>
              </div>
            </div>
          )}

          {/* Empty state */}
          {!activeResult && !mutation.isPending && !mutation.isError && (
            <div className="flex flex-col items-center justify-center min-h-[50vh] text-center py-12 sm:py-20 animate-in fade-in-0 zoom-in-95 duration-400">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border border-border bg-card/40 flex items-center justify-center mb-4">
                <Search className="w-5 h-5 sm:w-6 sm:h-6 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground mb-1">No analysis yet</p>
              <p className="text-xs text-muted-foreground max-w-xs px-4">
                Select a saved query from the sidebar or type your own causal question below.
              </p>
              <button
                onClick={() => setMobileSidebarOpen(true)}
                className="mt-4 lg:hidden text-xs px-3 py-2 rounded-lg border border-border bg-muted/20 text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors flex items-center gap-2"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Browse saved queries
              </button>
            </div>
          )}

          {/* Results */}
          {activeResult && !mutation.isPending && (
            <>
              {isComparing ? (
                /* Compare mode: side-by-side on md+, horizontal scroll on mobile */
                <div key={activeId} className="flex gap-4 sm:gap-5 overflow-x-auto pb-2 -mx-1 px-1">
                  <div className="min-w-[min(calc(100vw-2rem),400px)] w-full md:w-auto md:flex-1 md:min-w-0 shrink-0 animate-in fade-in-0 slide-in-from-left-3 duration-400">
                    <ResultPanel
                      result={activeResult}
                      label="Primary"
                      onFollowUp={submitQuery}
                      isPending={mutation.isPending}
                    />
                  </div>
                  <div
                    className="min-w-[min(calc(100vw-2rem),400px)] w-full md:w-auto md:flex-1 md:min-w-0 shrink-0 animate-in fade-in-0 slide-in-from-right-3 duration-400"
                    style={{ animationDelay: "80ms" }}
                  >
                    <ResultPanel
                      result={compareResult!}
                      label="Comparing"
                      onFollowUp={submitQuery}
                      isPending={mutation.isPending}
                    />
                  </div>
                </div>
              ) : (
                <div key={activeId} className="max-w-3xl mx-auto">
                  <ResultPanel result={activeResult} onFollowUp={submitQuery} isPending={mutation.isPending} />
                </div>
              )}
            </>
          )}
        </div>

        {/* Input bar */}
        <div className="shrink-0 border-t border-border bg-background/80 backdrop-blur-sm px-4 sm:px-6 py-3 sm:py-4">
          <div className="relative max-w-3xl mx-auto">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              placeholder={
                conversations.length > 0
                  ? "Ask a follow-up or new causal query…"
                  : "e.g. 'If the Fed hikes 50bps, what happens to Indian IT?'"
              }
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") submitQuery(searchText);
              }}
              disabled={mutation.isPending}
              className="w-full pl-10 pr-20 sm:pr-28 py-3 sm:py-3.5 text-sm bg-muted/30 border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-success/50 focus:border-success/50 disabled:opacity-50"
            />
            <button
              onClick={() => submitQuery(searchText)}
              disabled={mutation.isPending || searchText.trim().length < 10}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2.5 sm:px-3 py-1.5 text-xs bg-success/20 text-success border border-success/30 rounded-lg hover:bg-success/30 disabled:opacity-40 transition-colors flex items-center gap-1.5"
            >
              {mutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
              <span className="hidden sm:inline">{mutation.isPending ? "Running…" : "Run"}</span>
            </button>
          </div>
          {historyContextCount > 0 && (
            <p className="text-xs text-muted-foreground mt-1.5 sm:mt-2 max-w-3xl mx-auto">
              Follow-ups include {historyContextCount === 1 ? "this query" : `these ${historyContextCount} queries`} as
              context.
            </p>
          )}
        </div>
      </div>

      {/* ── Export Dialog ─────────────────────────────────────────────────── */}
      {showExportDialog && activeId && (
        <ExportDialog
          entry={conversations.find((c) => c.id === activeId)!}
          compareEntry={compareId ? conversations.find((c) => c.id === compareId) : null}
          onClose={() => setShowExportDialog(false)}
        />
      )}
    </div>
  );
}

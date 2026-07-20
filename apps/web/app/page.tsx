"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Brain,
  Shield,
  TrendingDown,
  TrendingUp,
  Zap,
} from "lucide-react";
import type { Signal } from "@/lib/types";
import type { MacroPayload } from "@/lib/macro";
import type { PortfolioHolding } from "@/lib/types";

type PortfolioResponse = { connected: boolean; holdings: PortfolioHolding[] };

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} failed`);
  return res.json() as Promise<T>;
}

export default function Overview() {
  const signalsQuery = useQuery({
    queryKey: ["signals", { limit: 200 }],
    queryFn: () => fetchJson<Signal[]>("/api/signals?limit=200"),
  });
  const macroQuery = useQuery({
    queryKey: ["macro"],
    queryFn: () => fetchJson<MacroPayload>("/api/macro"),
  });
  const portfolioQuery = useQuery({
    queryKey: ["portfolio"],
    queryFn: () => fetchJson<PortfolioResponse>("/api/portfolio"),
  });

  const signals = signalsQuery.data ?? [];
  const macro = macroQuery.data;
  const holdings = portfolioQuery.data?.holdings ?? [];
  const holdingsWithThesis = holdings.filter((h) => h.status !== undefined);

  const lastUpdated = [signalsQuery.dataUpdatedAt, macroQuery.dataUpdatedAt, portfolioQuery.dataUpdatedAt]
    .filter(Boolean)
    .sort((a, b) => b - a)[0];

  const STATS = [
    {
      label: "Events Ingested Today",
      value: String(signals.filter((s) => s.action === "INGEST").length),
      delta: `${signals.length} total seen`,
      up: true,
      icon: Activity,
      color: "text-info",
    },
    {
      label: "High-Density Signals",
      value: String(signals.filter((s) => s.density >= 0.7).length),
      delta: "Semantic score ≥ 0.70",
      up: true,
      icon: Zap,
      color: "text-success",
    },
    {
      label: "Active Theses",
      value: String(holdingsWithThesis.length),
      delta: `${holdingsWithThesis.filter((p) => p.status === "at-risk").length} at-risk · ${holdingsWithThesis.filter((p) => p.status === "broken").length} broken`,
      up: null,
      icon: Brain,
      color: "text-warning",
    },
    {
      label: "Credibility Alerts",
      value: String(holdingsWithThesis.filter((p) => p.status === "broken").length),
      delta: portfolioQuery.data?.connected ? "From connected broker" : "Connect a broker to sync",
      up: false,
      icon: Shield,
      color: "text-destructive",
    },
  ];

  const macroSummary = macro?.indicators.slice(0, 6) ?? [];

  return (
    <div className="h-full overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm border-b border-border px-8 py-4 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-lg text-foreground">Overview</h1>
          <p className="text-xs text-muted-foreground">
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-xs font-mono text-muted-foreground bg-muted/50 border border-border px-3 py-1.5 rounded-lg">
            {lastUpdated
              ? `Last refresh: ${new Date(lastUpdated).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`
              : "Loading…"}
          </div>
        </div>
      </div>

      <div className="px-8 py-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {STATS.map((stat) => (
            <div
              key={stat.label}
              className="p-5 rounded-xl border border-border bg-card/40 backdrop-blur-md flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-widest">
                  {stat.label}
                </span>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
              <div className="text-3xl font-bold font-mono text-foreground">{stat.value}</div>
              <div
                className={`text-xs flex items-center gap-1 ${
                  stat.up === true
                    ? "text-success"
                    : stat.up === false
                      ? "text-destructive"
                      : "text-muted-foreground"
                }`}
              >
                {stat.up === true && <TrendingUp className="w-3 h-3" />}
                {stat.up === false && <TrendingDown className="w-3 h-3" />}
                {stat.delta}
              </div>
            </div>
          ))}
        </div>

        {/* Signal Feed + Macro */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Signal Feed */}
          <div className="xl:col-span-2 rounded-xl border border-border bg-card/40 backdrop-blur-md flex flex-col">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-foreground">Signal Feed</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Latest high-density events · Semantic Density Score
                </p>
              </div>
              <span className="flex items-center gap-1.5 text-xs font-mono text-success border border-success/30 bg-success/10 px-2.5 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
                LIVE
              </span>
            </div>
            <div className="divide-y divide-border">
              {signalsQuery.isLoading && (
                <div className="px-5 py-8 text-center text-xs text-muted-foreground">Loading signals…</div>
              )}
              {!signalsQuery.isLoading && signals.length === 0 && (
                <div className="px-5 py-8 text-center text-xs text-muted-foreground">
                  No ingested articles yet.
                </div>
              )}
              {signals.slice(0, 6).map((signal) => (
                <div key={signal.id} className="px-5 py-3.5 flex gap-4">
                  <span className="text-xs font-mono text-muted-foreground shrink-0 mt-0.5 w-16">
                    {signal.time}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <p
                        className={`text-sm leading-snug ${
                          signal.action === "DISCARD"
                            ? "text-muted-foreground line-through"
                            : "text-foreground"
                        }`}
                      >
                        {signal.headline}
                      </p>
                      <span
                        className={`shrink-0 text-xs font-mono px-2 py-0.5 rounded border ${
                          signal.action === "INGEST"
                            ? "border-success/30 bg-success/10 text-success"
                            : "border-border bg-muted/50 text-muted-foreground"
                        }`}
                      >
                        {signal.action}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-muted-foreground">{signal.source}</span>
                      <span
                        className={`text-xs font-mono ${
                          signal.density > 0.7 ? "text-success" : "text-destructive"
                        }`}
                      >
                        SDS: {signal.density.toFixed(2)}
                      </span>
                      {signal.entities.slice(0, 2).map((e) => (
                        <span
                          key={e}
                          className="text-xs bg-muted/60 text-muted-foreground px-1.5 py-0.5 rounded font-mono"
                        >
                          {e}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Macro snapshot */}
          <div className="rounded-xl border border-border bg-card/40 backdrop-blur-md flex flex-col">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-foreground">Macro Snapshot</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Key indicators</p>
            </div>
            <div className="p-5 grid grid-cols-2 gap-3 flex-1">
              {macroQuery.isLoading && (
                <div className="col-span-2 text-center text-xs text-muted-foreground py-6">Loading…</div>
              )}
              {!macroQuery.isLoading && macroSummary.length === 0 && (
                <div className="col-span-2 text-center text-xs text-muted-foreground py-6">
                  No macro data yet. Run the ingest-macro job.
                </div>
              )}
              {macroSummary.map((m) => (
                <div key={m.id} className="bg-muted/30 rounded-lg p-3 border border-border">
                  <div className="text-xs text-muted-foreground mb-1 truncate">{m.label}</div>
                  <div className="font-mono font-semibold text-sm text-foreground">{m.value}</div>
                  <div
                    className={`text-xs font-mono mt-0.5 ${
                      m.deltaSign === 1
                        ? "text-success"
                        : m.deltaSign === -1
                          ? "text-destructive"
                          : "text-muted-foreground"
                    }`}
                  >
                    {m.delta}
                  </div>
                </div>
              ))}
            </div>
            {macro?.alerts.map((alert) => (
              <div key={alert.id} className="px-5 pb-5">
                <div className="rounded-lg border border-warning/30 bg-warning/5 p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-warning shrink-0" />
                    <span className="text-xs font-semibold text-warning">{alert.title}</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{alert.summary}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Portfolio + Propagation */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Thesis Watcher */}
          <div className="rounded-xl border border-border bg-card/40 backdrop-blur-md flex flex-col">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-foreground">Thesis Watcher</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Portfolio thesis health</p>
            </div>
            <div className="divide-y divide-border">
              {!portfolioQuery.isLoading && !portfolioQuery.data?.connected && (
                <div className="px-5 py-8 text-center text-xs text-muted-foreground">
                  No broker connected. Connect Zerodha from the Portfolio page to see live holdings here.
                </div>
              )}
              {portfolioQuery.data?.connected && holdingsWithThesis.length === 0 && (
                <div className="px-5 py-8 text-center text-xs text-muted-foreground">
                  No theses added yet. Open a held ticker and add one.
                </div>
              )}
              {holdingsWithThesis.map((stock) => {
                const cfg = {
                  intact: { label: "INTACT", cls: "border-success/30 bg-success/10 text-success" },
                  "at-risk": { label: "AT RISK", cls: "border-warning/30 bg-warning/10 text-warning" },
                  broken: { label: "BROKEN", cls: "border-destructive/30 bg-destructive/10 text-destructive" },
                }[stock.status!];
                const pnl = ((stock.lastPrice - stock.averagePrice) / stock.averagePrice) * 100;
                return (
                  <div key={stock.ticker} className="px-5 py-3.5">
                    <div className="flex items-start justify-between mb-1.5">
                      <div>
                        <span className="font-mono font-semibold text-sm text-foreground">
                          {stock.ticker}
                        </span>
                        {stock.name && (
                          <span className="text-xs text-muted-foreground ml-2">{stock.name}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-mono border px-2 py-0.5 rounded ${cfg.cls}`}>
                          {cfg.label}
                        </span>
                        <span
                          className={`text-xs font-mono font-semibold ${
                            pnl >= 0 ? "text-success" : "text-destructive"
                          }`}
                        >
                          {pnl >= 0 ? "+" : ""}
                          {pnl.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                    <p
                      className={`text-xs leading-relaxed ${
                        stock.status === "broken"
                          ? "text-destructive"
                          : stock.status === "at-risk"
                            ? "text-warning"
                            : "text-success"
                      }`}
                    >
                      → {stock.statusReason}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Propagation */}
          <div className="rounded-xl border border-border bg-card/40 backdrop-blur-md flex flex-col">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-foreground">Active Propagation Chains</h2>
              <p className="text-xs text-muted-foreground mt-0.5">3rd-degree causal shockwaves</p>
            </div>
            <div className="p-5 flex flex-col gap-4">
              {!macroQuery.isLoading && (macro?.propagationChains.length ?? 0) === 0 && (
                <div className="text-center text-xs text-muted-foreground py-6">No active chains.</div>
              )}
              {macro?.propagationChains.map((chain) => (
                <div
                  key={chain.id}
                  className={`rounded-lg border p-4 ${
                    chain.severity === "high"
                      ? "border-destructive/20 bg-destructive/5"
                      : "border-warning/20 bg-warning/5"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        chain.severity === "high"
                          ? "bg-destructive animate-ping"
                          : "bg-warning animate-pulse"
                      }`}
                    />
                    <span className="font-mono font-semibold text-sm text-foreground">
                      {chain.trigger}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {chain.chain.map((step) => (
                      <div key={step.degree} className="flex gap-3 text-xs">
                        <span className="shrink-0 font-mono text-muted-foreground w-6">
                          {step.degree}
                        </span>
                        <div>
                          <span className="font-medium text-foreground">{step.node}</span>
                          <span className="text-muted-foreground"> · {step.impact}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

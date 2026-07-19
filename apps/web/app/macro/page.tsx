"use client";

import { AlertTriangle, TrendingDown, TrendingUp, Minus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { TickerBadge } from "@/components/ticker-badge";
import type { MacroPayload } from "@/lib/macro";

const CATEGORY_ORDER = [
  "Monetary Policy",
  "Forex & Flows",
  "Commodities",
  "Equity",
] as const;

const IMPACT_COLORS: Record<string, string> = {
  "+++": "text-success font-bold",
  "++": "text-success",
  "+": "text-success/70",
  "~": "text-muted-foreground",
  "-": "text-destructive/70",
  "--": "text-destructive",
  "---": "text-destructive font-bold",
};

export default function MacroPage() {
  const [data, setData] = useState<MacroPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadMacro() {
      try {
        const res = await fetch("/api/macro", { cache: "no-store" });
        if (!res.ok) throw new Error(`Macro API returned ${res.status}`);
        const payload = (await res.json()) as MacroPayload;
        if (!cancelled) setData(payload);
      } catch (err) {
        console.error("[macro/page] failed to load macro monitor", err);
        if (!cancelled)
          setError("Macro monitor data is temporarily unavailable.");
      }
    }

    loadMacro();
    return () => {
      cancelled = true;
    };
  }, []);

  const grouped = useMemo(
    () =>
      CATEGORY_ORDER.map((cat) => ({
        category: cat,
        indicators: data?.indicators.filter((m) => m.category === cat) ?? [],
      })),
    [data],
  );

  const alert = data?.alerts[0];

  return (
    <div className="h-full overflow-y-auto">
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm border-b border-border px-8 py-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-bold text-lg text-foreground">Macro Monitor</h1>
            <p className="text-xs text-muted-foreground">
              Macro-economic context · Sector impact matrix · RBI tracker
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
              {data?.regime.replace("_", "-") ?? "loading"}
            </div>
            <div className="text-xs text-muted-foreground">
              {data
                ? new Date(data.generatedAt).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Syncing"}
            </div>
          </div>
        </div>
      </div>

      <div className="px-8 py-6 space-y-6">
        {error && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {!data && !error && (
          <div className="rounded-xl border border-border bg-card/40 p-5 text-sm text-muted-foreground">
            Loading macro monitor...
          </div>
        )}

        {/* Risk alert */}
        {alert && (
          <div className="rounded-xl border border-warning/30 bg-warning/5 p-5 flex items-start gap-4">
            <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-warning mb-1">
                {alert.title}
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {alert.summary}
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                {alert.tickers.map((t) => (
                  <TickerBadge key={t} symbol={t}>
                    <span className="text-xs font-mono border border-warning/30 bg-warning/10 text-warning px-2 py-0.5 rounded hover:bg-warning/20 transition-colors cursor-pointer">
                      {t}
                    </span>
                  </TickerBadge>
                ))}
                <span className="text-xs text-muted-foreground self-center">
                  — at-risk positions
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Indicators by category */}
        {data &&
          grouped.map(({ category, indicators }) => (
            <div
              key={category}
              className="rounded-xl border border-border bg-card/40 overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-border">
                <h2 className="font-semibold text-foreground">{category}</h2>
              </div>
              <div className="divide-y divide-border">
                {indicators.map((ind) => (
                  <div
                    key={ind.id}
                    className="px-5 py-4 flex items-start gap-4"
                  >
                    <div className="w-8 h-8 rounded-lg border border-border bg-muted/30 flex items-center justify-center shrink-0">
                      {ind.deltaSign === 1 ? (
                        <TrendingUp className="w-4 h-4 text-success" />
                      ) : ind.deltaSign === -1 ? (
                        <TrendingDown className="w-4 h-4 text-destructive" />
                      ) : (
                        <Minus className="w-4 h-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-medium text-sm text-foreground">
                          {ind.label}
                        </span>
                        <div className="text-right shrink-0">
                          <div className="font-mono font-semibold text-foreground">
                            {ind.value}
                          </div>
                          <div
                            className={`text-xs font-mono ${
                              ind.deltaSign === 1
                                ? "text-success"
                                : ind.deltaSign === -1
                                  ? "text-destructive"
                                  : "text-muted-foreground"
                            }`}
                          >
                            {ind.delta}
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        {ind.impactNote}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

        {/* Sector impact matrix */}
        {data && (
          <div className="rounded-xl border border-border bg-card/40 overflow-hidden">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-foreground">
                Sector Impact Matrix
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                How each macro factor affects key sectors ·{" "}
                <span className="text-success">+++</span> very positive ·{" "}
                <span className="text-destructive">---</span> very negative ·{" "}
                <span className="text-muted-foreground">~</span> neutral
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/20">
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-widest w-44">
                      Macro Factor
                    </th>
                    {["Banking", "FMCG", "Auto", "Paint", "IT", "Metals"].map(
                      (s) => (
                        <th
                          key={s}
                          className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-widest"
                        >
                          {s}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.sectorImpact.map((row) => (
                    <tr
                      key={row.factor}
                      className="hover:bg-muted/10 transition-colors"
                    >
                      <td className="px-4 py-3 font-medium text-foreground text-sm">
                        {row.factor}
                      </td>
                      {[
                        row.banking,
                        row.fmcg,
                        row.auto,
                        row.paint,
                        row.it,
                        row.metals,
                      ].map((val, i) => (
                        <td
                          key={i}
                          className={`px-4 py-3 text-center font-mono text-sm ${IMPACT_COLORS[val] ?? "text-muted-foreground"}`}
                        >
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Active macro-triggered propagation */}
        {data && (
          <div className="rounded-xl border border-border bg-card/40 overflow-hidden">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-foreground">
                Macro-Triggered Propagation
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Active causal chains from macro events
              </p>
            </div>
            <div className="p-5 grid md:grid-cols-2 gap-4">
              {data.propagationChains.slice(0, 2).map((chain) => (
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
                          <span className="font-medium text-foreground">
                            {step.node}
                          </span>
                          <span className="text-muted-foreground">
                            {" "}
                            · {step.impact}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* RBI rate timeline */}
        {data && (
          <div className="rounded-xl border border-border bg-card/40 overflow-hidden">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-foreground">
                RBI Rate Timeline
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Repo rate history · latest observations
              </p>
            </div>
            <div className="p-5">
              <div className="flex items-end gap-3 h-28">
                {data.rateTimeline.map((item) => {
                  const h = ((item.rate - 6.0) / 1.0) * 80;
                  return (
                    <div
                      key={item.month}
                      className="flex-1 flex flex-col items-center gap-1.5"
                    >
                      <span
                        className={`text-xs font-mono font-semibold ${
                          item.current ? "text-success" : "text-foreground"
                        }`}
                      >
                        {item.rate}%
                      </span>
                      <div
                        className={`w-full rounded-t transition-all ${
                          item.current ? "bg-success" : "bg-muted-foreground/40"
                        }`}
                        style={{ height: `${h}px`, minHeight: 8 }}
                      />
                      <span className="text-xs text-muted-foreground text-center leading-tight">
                        {item.month}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

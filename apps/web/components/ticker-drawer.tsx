"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { ArrowUpRight, Pencil, X } from "lucide-react";
import { useTickerDrawer } from "@/contexts/ticker-drawer";
import { ThesisEditor } from "@/components/thesis-editor";
import type { PortfolioHolding } from "@/lib/types";

const AdvancedRealTimeChart = dynamic(
  () => import("react-ts-tradingview-widgets").then((m) => m.AdvancedRealTimeChart),
  {
    ssr: false,
    loading: () => (
      <div
        className="w-full bg-muted/10 animate-pulse flex items-center justify-center text-xs text-muted-foreground"
        style={{ height: 320 }}
      >
        Loading chart…
      </div>
    ),
  },
);

const STATUS_STYLES = {
  intact:   "border-success/30 bg-success/10 text-success",
  "at-risk":"border-warning/30 bg-warning/10 text-warning",
  broken:   "border-destructive/30 bg-destructive/10 text-destructive",
};

export function TickerDrawer() {
  const { activeTicker, closeTicker } = useTickerDrawer();
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  const isOpen = activeTicker !== null;

  const { data } = useQuery({
    queryKey: ["portfolio"],
    queryFn: async () => {
      const res = await fetch("/api/portfolio");
      if (!res.ok) return { connected: false, holdings: [] as PortfolioHolding[] };
      return res.json() as Promise<{ connected: boolean; holdings: PortfolioHolding[] }>;
    },
    staleTime: 1000 * 60,
  });
  const holding = activeTicker ? (data?.holdings.find((p) => p.ticker === activeTicker) ?? null) : null;

  useEffect(() => {
    setEditing(false);
  }, [activeTicker]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeTicker(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, closeTicker]);

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={closeTicker}
        className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Panel */}
      <div
        className={`fixed top-0 right-0 h-full w-[440px] z-50 flex flex-col bg-background border-l border-border shadow-2xl transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center gap-3 px-5 py-4 border-b border-border">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-base text-foreground">{activeTicker}</span>
              <span className="text-[10px] font-mono text-muted-foreground px-1.5 py-0.5 rounded border border-border bg-muted/20 uppercase tracking-widest">
                NSE
              </span>
              {holding?.status && (
                <span className={`text-[10px] font-mono border px-1.5 py-0.5 rounded ${STATUS_STYLES[holding.status]}`}>
                  {holding.status.replace("-", " ")}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 truncate">
              {holding?.sector ?? "Indian Equity"}
            </p>
          </div>
          <button
            onClick={() => { if (!activeTicker) return; router.push(`/stocks/${activeTicker}`); closeTicker(); }}
            title="Open full-page chart"
            className="p-2 rounded-lg hover:bg-muted/20 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowUpRight className="w-4 h-4" />
          </button>
          <button
            onClick={closeTicker}
            className="p-2 rounded-lg hover:bg-muted/20 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Chart — flush, no border wrapper, TradingView dark theme blends naturally */}
        {activeTicker && (
          <div className="shrink-0 border-b border-border overflow-hidden">
            <AdvancedRealTimeChart
              symbol={`NSE:${activeTicker}`}
              theme="dark"
              height={300}
              autosize={true}
              hide_side_toolbar={true}
              hide_top_toolbar={false}
              allow_symbol_change={false}
              save_image={false}
              locale="en"
              toolbar_bg="#09090b"
              container_id={`tv-drawer-${activeTicker}`}
            />
          </div>
        )}

        {/* Portfolio strip */}
        {holding ? (
          <div className="flex-1 overflow-y-auto min-h-0">
            <div className="px-5 py-4 space-y-4">

              {/* Price metrics */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "Avg Price", value: `₹${holding.averagePrice.toLocaleString("en-IN")}` },
                  { label: "LTP",       value: `₹${holding.lastPrice.toLocaleString("en-IN")}` },
                  {
                    label: "P&L",
                    value: (() => {
                      const pnl = ((holding.lastPrice - holding.averagePrice) / holding.averagePrice) * 100;
                      return `${pnl >= 0 ? "+" : ""}${pnl.toFixed(1)}%`;
                    })(),
                  },
                ].map((cell) => (
                  <div key={cell.label} className="rounded-lg bg-muted/10 border border-border px-3 py-2.5 text-center">
                    <p className="text-[10px] text-muted-foreground mb-1 uppercase tracking-widest">{cell.label}</p>
                    <p className="font-mono font-semibold text-sm text-foreground">{cell.value}</p>
                  </div>
                ))}
              </div>

              {editing ? (
                <ThesisEditor ticker={activeTicker!} holding={holding} onDone={() => setEditing(false)} />
              ) : (
                <>
                  {holding.targetPrice !== undefined && (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Target price</span>
                      <span className="font-mono text-sm text-success font-semibold">
                        ₹{holding.targetPrice.toLocaleString("en-IN")}
                      </span>
                    </div>
                  )}

                  {holding.thesis ? (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">
                          Investment Thesis
                        </p>
                        <button
                          onClick={() => setEditing(true)}
                          className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground"
                        >
                          <Pencil className="w-3 h-3" /> Edit
                        </button>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">{holding.thesis}</p>
                    </div>
                  ) : (
                    <button
                      onClick={() => setEditing(true)}
                      className="w-full rounded-lg border border-dashed border-border px-4 py-3 text-xs text-muted-foreground hover:text-foreground hover:border-success/40 transition-colors"
                    >
                      + Add investment thesis
                    </button>
                  )}

                  {holding.status && holding.statusReason && (
                    <div className={`rounded-lg border px-4 py-3 ${STATUS_STYLES[holding.status]}`}>
                      <p className="text-[10px] font-semibold uppercase tracking-widest mb-1 opacity-70">Current Status</p>
                      <p className="text-xs leading-relaxed opacity-80">{holding.statusReason}</p>
                    </div>
                  )}

                  {/* Bottom metrics */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: "Qty",      value: holding.quantity.toLocaleString("en-IN") },
                      { label: "Exchange", value: holding.exchange ?? "NSE" },
                      { label: "Sector",   value: holding.sector ?? "Unclassified" },
                    ].map((cell) => (
                      <div key={cell.label} className="rounded-lg bg-muted/10 border border-border px-3 py-2.5 text-center">
                        <p className="text-[10px] text-muted-foreground mb-1 uppercase tracking-widest">{cell.label}</p>
                        <p className="font-mono font-semibold text-xs text-foreground leading-snug">{cell.value}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          /* Non-portfolio ticker */
          activeTicker && (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 px-5 pb-10 text-center">
              <p className="text-xs text-muted-foreground">
                <span className="font-mono font-semibold text-foreground">{activeTicker}</span> is not in your tracked portfolio.
              </p>
              <button
                onClick={() => { router.push(`/stocks/${activeTicker}`); closeTicker(); }}
                className="text-xs px-3 py-2 rounded-lg border border-border bg-muted/10 hover:bg-muted/20 text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                Open full-page chart
              </button>
            </div>
          )
        )}
      </div>
    </>
  );
}

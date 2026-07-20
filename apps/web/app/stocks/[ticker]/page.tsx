"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { ArrowLeft, Pencil } from "lucide-react";
import { ThesisEditor } from "@/components/thesis-editor";
import type { PortfolioHolding } from "@/lib/types";

const AdvancedRealTimeChart = dynamic(
  () => import("react-ts-tradingview-widgets").then((m) => m.AdvancedRealTimeChart),
  {
    ssr: false,
    loading: () => (
      <div
        className="w-full bg-muted/20 animate-pulse rounded-lg flex items-center justify-center text-xs text-muted-foreground"
        style={{ height: 620 }}
      >
        Loading chart…
      </div>
    ),
  },
);

const STATUS_STYLES = {
  intact: "border-success/30 bg-success/10 text-success",
  "at-risk": "border-warning/30 bg-warning/10 text-warning",
  broken: "border-destructive/30 bg-destructive/10 text-destructive",
};

export default function StockPage({ params }: { params: Promise<{ ticker: string }> }) {
  const { ticker } = use(params);
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  const { data } = useQuery({
    queryKey: ["portfolio"],
    queryFn: async () => {
      const res = await fetch("/api/portfolio");
      if (!res.ok) return { connected: false, holdings: [] as PortfolioHolding[] };
      return res.json() as Promise<{ connected: boolean; holdings: PortfolioHolding[] }>;
    },
    staleTime: 1000 * 60,
  });
  const holding = data?.holdings.find((p) => p.ticker === ticker);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="shrink-0 sticky top-0 z-10 bg-background/80 backdrop-blur-sm border-b border-border px-6 py-3.5 flex items-center gap-4">
        <button
          onClick={() => router.back()}
          className="p-2 rounded-lg border border-border hover:bg-muted/20 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-lg text-foreground">{ticker}</span>
            <span className="text-xs font-mono text-muted-foreground px-1.5 py-0.5 rounded border border-border bg-muted/20">
              NSE
            </span>
            {holding?.status && (
              <span className={`text-xs font-mono border px-2 py-0.5 rounded ${STATUS_STYLES[holding.status]}`}>
                {holding.status.toUpperCase().replace("-", " ")}
              </span>
            )}
          </div>
          {holding && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {holding.sector ?? "Held position"}
            </p>
          )}
        </div>
        {holding && (
          <div className="hidden md:flex items-center gap-6 text-right shrink-0">
            <div>
              <p className="text-xs text-muted-foreground">LTP</p>
              <p className="font-mono font-semibold text-sm text-foreground">
                ₹{holding.lastPrice.toLocaleString("en-IN")}
              </p>
            </div>
            {holding.targetPrice !== undefined && (
              <div>
                <p className="text-xs text-muted-foreground">Target</p>
                <p className="font-mono font-semibold text-sm text-success">
                  ₹{holding.targetPrice.toLocaleString("en-IN")}
                </p>
              </div>
            )}
            <div>
              <p className="text-xs text-muted-foreground">Qty</p>
              <p className="font-mono font-semibold text-sm text-foreground">{holding.quantity}</p>
            </div>
          </div>
        )}
      </div>

      {/* Chart — flush, no extra border, TradingView dark theme blends naturally */}
      <div className="shrink-0 border-b border-border overflow-hidden">
        <AdvancedRealTimeChart
          symbol={`NSE:${ticker}`}
          theme="dark"
          height={520}
          autosize={true}
          allow_symbol_change={false}
          save_image={false}
          locale="en"
          toolbar_bg="#09090b"
          container_id={`tv-full-${ticker}`}
        />
      </div>

      {/* Portfolio info (if held) */}
      {holding && (
        <div className="flex-1 overflow-y-auto min-h-0 px-6 py-6">
          <div className="rounded-xl border border-border bg-card/40 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-sm text-foreground">Investment Thesis</h2>
              {holding.thesisDate && !editing && (
                <span className="text-xs text-muted-foreground font-mono">
                  Since {holding.thesisDate}
                </span>
              )}
            </div>

            {editing ? (
              <ThesisEditor ticker={ticker} holding={holding} onDone={() => setEditing(false)} />
            ) : holding.thesis ? (
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-3">{holding.thesis}</p>
                  <ul className="space-y-1">
                    {holding.thesisBullets?.map((b, i) => (
                      <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                        <span className="text-success mt-0.5">·</span>
                        {b}
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={() => setEditing(true)}
                    className="mt-3 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <Pencil className="w-3 h-3" /> Edit thesis
                  </button>
                </div>
                <div className="space-y-2">
                  {holding.status && holding.statusReason && (
                    <div className={`rounded-lg border px-4 py-3 ${STATUS_STYLES[holding.status]}`}>
                      <p className="text-xs font-semibold mb-1 opacity-80">Current Status</p>
                      <p className="text-xs leading-relaxed opacity-75">{holding.statusReason}</p>
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: "Avg Price", value: `₹${holding.averagePrice.toLocaleString("en-IN")}` },
                      { label: "LTP", value: `₹${holding.lastPrice.toLocaleString("en-IN")}` },
                      { label: "Exchange", value: holding.exchange ?? "NSE" },
                    ].map((cell) => (
                      <div key={cell.label} className="rounded-lg border border-border bg-muted/10 px-2 py-2 text-center">
                        <p className="text-xs text-muted-foreground mb-0.5">{cell.label}</p>
                        <p className="font-mono font-semibold text-xs text-foreground">{cell.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setEditing(true)}
                className="w-full rounded-lg border border-dashed border-border px-4 py-6 text-sm text-muted-foreground hover:text-foreground hover:border-success/40 transition-colors"
              >
                + Add an investment thesis for {ticker}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

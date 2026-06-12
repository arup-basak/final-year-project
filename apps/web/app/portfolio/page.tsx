"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  TrendingDown,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { PORTFOLIO, type PortfolioStock, type ThesisStatus } from "@/lib/mock-data";
import { TickerBadge } from "@/components/ticker-badge";

const STATUS_CONFIG: Record<
  ThesisStatus,
  { label: string; cls: string; rowCls: string; icon: typeof AlertTriangle }
> = {
  intact: {
    label: "INTACT",
    cls: "border-success/30 bg-success/10 text-success",
    rowCls: "",
    icon: TrendingUp,
  },
  "at-risk": {
    label: "AT RISK",
    cls: "border-warning/30 bg-warning/10 text-warning",
    rowCls: "bg-warning/3",
    icon: AlertTriangle,
  },
  broken: {
    label: "BROKEN",
    cls: "border-destructive/30 bg-destructive/10 text-destructive",
    rowCls: "bg-destructive/3",
    icon: XCircle,
  },
};

function PortfolioCard({
  stock,
  expanded,
  onToggle,
}: {
  stock: PortfolioStock;
  expanded: boolean;
  onToggle: () => void;
}) {
  const cfg = STATUS_CONFIG[stock.status];
  const pnl = ((stock.cmp - stock.bought) / stock.bought) * 100;
  const pnlAbs = stock.cmp - stock.bought;

  return (
    <div
      className={`rounded-xl border border-border bg-card/40 overflow-hidden transition-colors ${
        stock.status === "broken" ? "border-destructive/20" : stock.status === "at-risk" ? "border-warning/20" : ""
      }`}
    >
      <button
        onClick={onToggle}
        className="w-full px-5 py-4 flex items-center gap-4 hover:bg-muted/10 transition-colors text-left"
      >
        {/* Ticker */}
        <div className="w-28 shrink-0">
          <TickerBadge symbol={stock.ticker} className="font-mono font-bold text-foreground hover:text-success hover:underline transition-colors">
            {stock.ticker}
          </TickerBadge>
          <div className="text-xs text-muted-foreground">{stock.sector}</div>
        </div>

        {/* Name */}
        <div className="flex-1 min-w-0">
          <div className="font-medium text-sm text-foreground">{stock.name}</div>
          <div className="text-xs text-muted-foreground truncate mt-0.5 max-w-md">
            {stock.thesis}
          </div>
        </div>

        {/* Prices */}
        <div className="text-right shrink-0 hidden lg:block">
          <div className="text-xs text-muted-foreground">
            ₹{stock.bought.toLocaleString("en-IN")} → ₹{stock.cmp.toLocaleString("en-IN")}
          </div>
          <div
            className={`font-mono font-semibold text-sm flex items-center justify-end gap-1 ${
              pnl >= 0 ? "text-success" : "text-destructive"
            }`}
          >
            {pnl >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
            {pnl >= 0 ? "+" : ""}
            {pnl.toFixed(1)}% (₹{pnlAbs >= 0 ? "+" : ""}
            {pnlAbs.toFixed(0)})
          </div>
        </div>

        {/* Status */}
        <div className="shrink-0">
          <span className={`text-xs font-mono border px-2 py-0.5 rounded ${cfg.cls}`}>
            {cfg.label}
          </span>
        </div>

        {/* Toggle */}
        <div className="shrink-0 text-muted-foreground">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-border px-5 py-5 grid md:grid-cols-2 gap-6">
          {/* Thesis details */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
              Investment Thesis
            </h4>
            <ul className="space-y-2">
              {stock.thesisBullets.map((b) => (
                <li key={b} className="flex items-start gap-2 text-sm text-foreground">
                  <span className="text-success mt-0.5 shrink-0">›</span>
                  {b}
                </li>
              ))}
            </ul>
          </div>

          {/* Status + metrics */}
          <div className="space-y-4">
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2">
                Thesis Status
              </h4>
              <div
                className={`rounded-lg border p-3 text-sm leading-relaxed ${
                  stock.status === "broken"
                    ? "border-destructive/30 bg-destructive/5 text-destructive"
                    : stock.status === "at-risk"
                      ? "border-warning/30 bg-warning/5 text-warning"
                      : "border-success/30 bg-success/5 text-success"
                }`}
              >
                {stock.statusReason}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Target", value: `₹${stock.targetPrice.toLocaleString("en-IN")}` },
                { label: "Mkt Cap", value: stock.marketCap },
                { label: "P/E", value: `${stock.pe}x` },
              ].map((m) => (
                <div key={m.label} className="bg-muted/30 rounded-lg p-3 border border-border">
                  <div className="text-xs text-muted-foreground">{m.label}</div>
                  <div className="font-mono font-semibold text-sm text-foreground mt-0.5">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="text-xs text-muted-foreground">
              Thesis initiated: {stock.thesisDate}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PortfolioPage() {
  const [expandedTicker, setExpandedTicker] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<ThesisStatus | "All">("All");

  const filtered = filterStatus === "All" ? PORTFOLIO : PORTFOLIO.filter((p) => p.status === filterStatus);

  const totalInvested = PORTFOLIO.reduce((a, p) => a + p.bought, 0);
  const totalCurrent = PORTFOLIO.reduce((a, p) => a + p.cmp, 0);
  const totalPnlPct = ((totalCurrent - totalInvested) / totalInvested) * 100;

  const intactCount = PORTFOLIO.filter((p) => p.status === "intact").length;
  const atRiskCount = PORTFOLIO.filter((p) => p.status === "at-risk").length;
  const brokenCount = PORTFOLIO.filter((p) => p.status === "broken").length;

  return (
    <div className="h-full overflow-y-auto">
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm border-b border-border px-8 py-4">
        <h1 className="font-bold text-lg text-foreground">Portfolio</h1>
        <p className="text-xs text-muted-foreground">Thesis health · Credibility tracking</p>
      </div>

      <div className="px-8 py-6 space-y-6">
        {/* Summary */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            {
              label: "Portfolio P&L",
              value: `${totalPnlPct >= 0 ? "+" : ""}${totalPnlPct.toFixed(1)}%`,
              cls: totalPnlPct >= 0 ? "text-success" : "text-destructive",
              sub: `${PORTFOLIO.length} positions tracked`,
            },
            { label: "Thesis Intact", value: intactCount, cls: "text-success", sub: "No adverse events" },
            { label: "At Risk", value: atRiskCount, cls: "text-warning", sub: "Monitor closely" },
            { label: "Thesis Broken", value: brokenCount, cls: "text-destructive", sub: "Exit or reassess" },
          ].map((s) => (
            <div
              key={s.label}
              className="p-5 rounded-xl border border-border bg-card/40 flex flex-col gap-2"
            >
              <span className="text-xs text-muted-foreground uppercase tracking-widest">
                {s.label}
              </span>
              <span className={`text-3xl font-bold font-mono ${s.cls}`}>{s.value}</span>
              <span className="text-xs text-muted-foreground">{s.sub}</span>
            </div>
          ))}
        </div>

        {/* Thesis health bar */}
        <div className="rounded-xl border border-border bg-card/40 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm text-foreground">Thesis Health Breakdown</h3>
            <span className="text-xs text-muted-foreground">{PORTFOLIO.length} total positions</span>
          </div>
          <div className="h-4 rounded-full overflow-hidden flex">
            <div
              className="bg-success transition-all"
              style={{ width: `${(intactCount / PORTFOLIO.length) * 100}%` }}
            />
            <div
              className="bg-warning transition-all"
              style={{ width: `${(atRiskCount / PORTFOLIO.length) * 100}%` }}
            />
            <div
              className="bg-destructive transition-all"
              style={{ width: `${(brokenCount / PORTFOLIO.length) * 100}%` }}
            />
          </div>
          <div className="flex gap-4 mt-2">
            {[
              { label: `Intact (${intactCount})`, cls: "bg-success" },
              { label: `At-Risk (${atRiskCount})`, cls: "bg-warning" },
              { label: `Broken (${brokenCount})`, cls: "bg-destructive" },
            ].map((l) => (
              <div key={l.label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className={`w-2 h-2 rounded-full ${l.cls}`} />
                {l.label}
              </div>
            ))}
          </div>
        </div>

        {/* Filter */}
        <div className="flex gap-2">
          {(["All", "intact", "at-risk", "broken"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilterStatus(f)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize ${
                filterStatus === f
                  ? "bg-success/10 text-success border border-success/30"
                  : "bg-muted/30 text-muted-foreground border border-border hover:text-foreground hover:bg-muted/50"
              }`}
            >
              {f === "All" ? "All" : STATUS_CONFIG[f as ThesisStatus].label}
            </button>
          ))}
        </div>

        {/* Portfolio cards */}
        <div className="space-y-3">
          {filtered.map((stock) => (
            <PortfolioCard
              key={stock.ticker}
              stock={stock}
              expanded={expandedTicker === stock.ticker}
              onToggle={() =>
                setExpandedTicker(expandedTicker === stock.ticker ? null : stock.ticker)
              }
            />
          ))}
        </div>

        {/* Credibility alerts */}
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-5">
          <h3 className="font-semibold text-sm text-foreground mb-4 flex items-center gap-2">
            <XCircle className="w-4 h-4 text-destructive" />
            Credibility Discounts Flagged
          </h3>
          <div className="space-y-4">
            <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4">
              <div className="flex items-start justify-between mb-2">
                <span className="font-mono font-semibold text-sm text-foreground">ZOMATO</span>
                <span className="text-xs font-mono border border-destructive/30 bg-destructive/10 text-destructive px-2 py-0.5 rounded">
                  CREDIBILITY DISCOUNT
                </span>
              </div>
              <div className="grid md:grid-cols-2 gap-3 text-xs font-mono">
                <div className="bg-muted/30 rounded p-3 border border-border">
                  <div className="text-muted-foreground mb-1">Q1 FY25 Earnings Call</div>
                  <div className="text-success">"We have no plans to dilute equity. Our cash position is strong enough to fund Blinkit expansion."</div>
                </div>
                <div className="bg-muted/30 rounded p-3 border border-border">
                  <div className="text-muted-foreground mb-1">Today · NSE Exchange Filing</div>
                  <div className="text-destructive">"Board approves ₹2,500 Cr QIP at ₹185/share. Proceeds for business development."</div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-3">
                Action: Apply credibility discount to P/E multiple. Reduce target from ₹220 to ₹195. EPS dilution ~3.5%.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

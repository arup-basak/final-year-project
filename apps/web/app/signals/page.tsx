"use client";

import { useState, useMemo } from "react";
import { Filter, Search } from "lucide-react";
import { SIGNALS, type SignalCategory } from "@/lib/mock-data";

const CATEGORIES: SignalCategory[] = [
  "Macro",
  "Earnings",
  "Commodity",
  "Regulatory",
  "Credibility",
  "Generic",
];

const CATEGORY_COLORS: Record<SignalCategory, string> = {
  Macro: "border-blue-500/30 bg-blue-500/10 text-blue-400",
  Earnings: "border-success/30 bg-success/10 text-success",
  Commodity: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  Regulatory: "border-purple-500/30 bg-purple-500/10 text-purple-400",
  Credibility: "border-destructive/30 bg-destructive/10 text-destructive",
  Generic: "border-border bg-muted/30 text-muted-foreground",
};

export default function SignalsPage() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<SignalCategory | "All">("All");
  const [actionFilter, setActionFilter] = useState<"All" | "INGEST" | "DISCARD">("All");
  const [minDensity, setMinDensity] = useState(0);

  const filtered = useMemo(
    () =>
      SIGNALS.filter((s) => {
        if (categoryFilter !== "All" && s.category !== categoryFilter) return false;
        if (actionFilter !== "All" && s.action !== actionFilter) return false;
        if (s.density < minDensity) return false;
        if (
          search &&
          !s.headline.toLowerCase().includes(search.toLowerCase()) &&
          !s.source.toLowerCase().includes(search.toLowerCase()) &&
          !s.entities.some((e) => e.toLowerCase().includes(search.toLowerCase()))
        )
          return false;
        return true;
      }),
    [search, categoryFilter, actionFilter, minDensity]
  );

  const ingestCount = SIGNALS.filter((s) => s.action === "INGEST").length;
  const discardCount = SIGNALS.filter((s) => s.action === "DISCARD").length;
  const avgDensity =
    SIGNALS.reduce((a, b) => a + b.density, 0) / SIGNALS.length;
  const highDensityCount = SIGNALS.filter((s) => s.density >= 0.7).length;

  return (
    <div>
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm border-b border-border px-8 py-4">
        <h1 className="font-bold text-lg text-foreground">Signal Feed</h1>
        <p className="text-xs text-muted-foreground">
          Real-time ingestion log · Semantic Density Score filter
        </p>
      </div>

      <div className="px-8 py-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            { label: "Events Today", value: SIGNALS.length, cls: "text-foreground" },
            { label: "Ingested", value: ingestCount, cls: "text-success" },
            { label: "Discarded", value: discardCount, cls: "text-destructive" },
            {
              label: "Avg Density",
              value: avgDensity.toFixed(2),
              cls: highDensityCount > 10 ? "text-success" : "text-warning",
            },
          ].map((s) => (
            <div
              key={s.label}
              className="p-5 rounded-xl border border-border bg-card/40 flex flex-col gap-2"
            >
              <span className="text-xs text-muted-foreground uppercase tracking-widest">
                {s.label}
              </span>
              <span className={`text-3xl font-bold font-mono ${s.cls}`}>
                {s.value}
              </span>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="rounded-xl border border-border bg-card/40 p-4">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search headlines, sources, entities..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm bg-muted/50 border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-success/50"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as SignalCategory | "All")}
                className="text-sm bg-muted/50 border border-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-success/50"
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value as "All" | "INGEST" | "DISCARD")}
                className="text-sm bg-muted/50 border border-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-success/50"
              >
                <option value="All">All Actions</option>
                <option value="INGEST">INGEST only</option>
                <option value="DISCARD">DISCARD only</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground whitespace-nowrap">
                Min SDS: {minDensity.toFixed(1)}
              </span>
              <input
                type="range"
                min="0"
                max="0.9"
                step="0.1"
                value={minDensity}
                onChange={(e) => setMinDensity(Number(e.target.value))}
                className="w-24 accent-green-500"
              />
            </div>

            <span className="text-xs text-muted-foreground ml-auto">
              {filtered.length} / {SIGNALS.length} shown
            </span>
          </div>
        </div>

        {/* Signal Table */}
        <div className="rounded-xl border border-border bg-card/40 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/20">
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-widest w-20">
                    Time
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-widest">
                    Headline
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-widest w-32">
                    Source
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-widest w-24">
                    Category
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-widest w-16">
                    SDS
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-widest w-20">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((signal) => (
                  <tr
                    key={signal.id}
                    className={`hover:bg-muted/10 transition-colors ${
                      signal.action === "DISCARD" ? "opacity-50" : ""
                    }`}
                  >
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      {signal.time}
                    </td>
                    <td className="px-4 py-3">
                      <p
                        className={`text-sm leading-snug mb-1 ${
                          signal.action === "DISCARD"
                            ? "line-through text-muted-foreground"
                            : "text-foreground"
                        }`}
                      >
                        {signal.headline}
                      </p>
                      {signal.entities.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {signal.entities.map((e) => (
                            <span
                              key={e}
                              className="text-xs bg-muted/60 text-muted-foreground px-1.5 py-0.5 rounded font-mono"
                            >
                              {e}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{signal.source}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-mono border px-2 py-0.5 rounded ${CATEGORY_COLORS[signal.category]}`}
                      >
                        {signal.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`font-mono text-sm font-semibold ${
                          signal.density >= 0.7
                            ? "text-success"
                            : signal.density >= 0.4
                              ? "text-warning"
                              : "text-destructive"
                        }`}
                      >
                        {signal.density.toFixed(2)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`text-xs font-mono border px-2 py-0.5 rounded ${
                          signal.action === "INGEST"
                            ? "border-success/30 bg-success/10 text-success"
                            : "border-border bg-muted/30 text-muted-foreground"
                        }`}
                      >
                        {signal.action}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filtered.length === 0 && (
              <div className="text-center py-16 text-muted-foreground text-sm">
                No signals match your current filters.
              </div>
            )}
          </div>
        </div>

        {/* Density distribution */}
        <div className="rounded-xl border border-border bg-card/40 p-5">
          <h3 className="font-semibold text-sm text-foreground mb-4">
            Semantic Density Distribution
          </h3>
          <div className="space-y-2">
            {[
              { label: "0.9–1.0 (Critical)", signals: SIGNALS.filter((s) => s.density >= 0.9), cls: "bg-destructive" },
              { label: "0.7–0.9 (High)", signals: SIGNALS.filter((s) => s.density >= 0.7 && s.density < 0.9), cls: "bg-success" },
              { label: "0.4–0.7 (Medium)", signals: SIGNALS.filter((s) => s.density >= 0.4 && s.density < 0.7), cls: "bg-warning" },
              { label: "0.0–0.4 (Noise)", signals: SIGNALS.filter((s) => s.density < 0.4), cls: "bg-muted-foreground" },
            ].map((bucket) => (
              <div key={bucket.label} className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground w-40 shrink-0">{bucket.label}</span>
                <div className="flex-1 h-5 bg-muted/30 rounded overflow-hidden">
                  <div
                    className={`h-full ${bucket.cls} rounded transition-all`}
                    style={{ width: `${(bucket.signals.length / SIGNALS.length) * 100}%` }}
                  />
                </div>
                <span className="text-xs font-mono text-muted-foreground w-8 text-right">
                  {bucket.signals.length}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

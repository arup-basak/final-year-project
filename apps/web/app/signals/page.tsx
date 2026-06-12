"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Filter, Search, RefreshCw } from "lucide-react";
import type { Signal, SignalCategory } from "@/lib/types";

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

  const {
    data: signals = [],
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery<Signal[]>({
    queryKey: ["signals", { search, categoryFilter, actionFilter, minDensity }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (categoryFilter !== "All") params.set("category", categoryFilter);
      if (actionFilter !== "All") params.set("action", actionFilter);
      if (minDensity > 0) params.set("minDensity", String(minDensity));
      params.set("limit", "200");
      const res = await fetch(`/api/signals?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch signals");
      return res.json();
    },
    staleTime: 1000 * 60 * 2,
    refetchInterval: 1000 * 60 * 2,
  });

  const ingestCount = signals.filter((s) => s.action === "INGEST").length;
  const discardCount = signals.filter((s) => s.action === "DISCARD").length;
  const avgDensity =
    signals.length > 0 ? signals.reduce((a, b) => a + b.density, 0) / signals.length : 0;
  const highDensityCount = signals.filter((s) => s.density >= 0.7).length;

  return (
    <div className="h-full overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm border-b border-border px-8 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-bold text-lg text-foreground">Signal Feed</h1>
            <p className="text-xs text-muted-foreground">
              Real-time ingestion log · Semantic Density Score filter
            </p>
          </div>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-40"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`} />
            {isFetching ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      <div className="px-8 py-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            { label: "Events", value: signals.length, cls: "text-foreground" },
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
                {isLoading ? "—" : s.value}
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
              {isLoading ? "Loading…" : `${signals.length} shown`}
            </span>
          </div>
        </div>

        {/* Error banner */}
        {isError && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            Failed to load signals. Check your database connection and try refreshing.
          </div>
        )}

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
                {isLoading &&
                  Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-4 py-3">
                        <div className="h-3 w-12 bg-muted/40 rounded" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="h-3 w-full bg-muted/40 rounded mb-1.5" />
                        <div className="h-2.5 w-2/3 bg-muted/30 rounded" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="h-3 w-20 bg-muted/40 rounded" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="h-5 w-16 bg-muted/40 rounded" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="h-3 w-8 bg-muted/40 rounded ml-auto" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="h-5 w-14 bg-muted/40 rounded mx-auto" />
                      </td>
                    </tr>
                  ))}

                {!isLoading &&
                  signals.map((signal) => (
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

            {!isLoading && !isError && signals.length === 0 && (
              <div className="text-center py-16 text-muted-foreground text-sm">
                No signals found. Run the ingest task to populate the feed.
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
              {
                label: "0.9–1.0 (Critical)",
                count: signals.filter((s) => s.density >= 0.9).length,
                cls: "bg-destructive",
              },
              {
                label: "0.7–0.9 (High)",
                count: signals.filter((s) => s.density >= 0.7 && s.density < 0.9).length,
                cls: "bg-success",
              },
              {
                label: "0.4–0.7 (Medium)",
                count: signals.filter((s) => s.density >= 0.4 && s.density < 0.7).length,
                cls: "bg-warning",
              },
              {
                label: "0.0–0.4 (Noise)",
                count: signals.filter((s) => s.density < 0.4).length,
                cls: "bg-muted-foreground",
              },
            ].map((bucket) => (
              <div key={bucket.label} className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground w-40 shrink-0">{bucket.label}</span>
                <div className="flex-1 h-5 bg-muted/30 rounded overflow-hidden">
                  <div
                    className={`h-full ${bucket.cls} rounded transition-all`}
                    style={{
                      width:
                        signals.length > 0
                          ? `${(bucket.count / signals.length) * 100}%`
                          : "0%",
                    }}
                  />
                </div>
                <span className="text-xs font-mono text-muted-foreground w-8 text-right">
                  {bucket.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

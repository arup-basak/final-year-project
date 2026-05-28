"use client";

import { useState } from "react";
import { BookOpen, ChevronRight, Search, TrendingDown, TrendingUp } from "lucide-react";
import { RESEARCH_QUERIES, type ResearchQuery } from "@/lib/mock-data";

export default function ResearchPage() {
  const [selectedQuery, setSelectedQuery] = useState<ResearchQuery | null>(null);
  const [searchText, setSearchText] = useState("");

  function handleQueryClick(q: ResearchQuery) {
    setSearchText(q.query);
    setSelectedQuery(q);
  }

  return (
    <div>
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm border-b border-border px-8 py-4">
        <h1 className="font-bold text-lg text-foreground">Research</h1>
        <p className="text-xs text-muted-foreground">
          Causal inference queries · 3rd-degree propagation analysis
        </p>
      </div>

      <div className="px-8 py-6 space-y-6">
        {/* Search */}
        <div className="rounded-xl border border-border bg-card/40 p-5">
          <label className="block text-xs font-medium text-muted-foreground uppercase tracking-widest mb-3">
            Causal Query Engine
          </label>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="e.g. 'If Crude hits $90, which paint company loses the most margin?'"
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                if (!e.target.value) setSelectedQuery(null);
              }}
              className="w-full pl-11 pr-4 py-3.5 text-sm bg-muted/30 border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-success/50 focus:border-success/50"
            />
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            Try one of the example queries below, or type your own causal question.
          </p>
        </div>

        {/* Example queries */}
        <div className="rounded-xl border border-border bg-card/40 p-5">
          <h2 className="font-semibold text-sm text-foreground mb-4 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-muted-foreground" />
            Saved Queries
          </h2>
          <div className="space-y-2">
            {RESEARCH_QUERIES.map((q) => (
              <button
                key={q.id}
                onClick={() => handleQueryClick(q)}
                className={`w-full text-left px-4 py-3.5 rounded-lg border transition-colors group ${
                  selectedQuery?.id === q.id
                    ? "border-success/40 bg-success/5"
                    : "border-border bg-muted/20 hover:border-success/20 hover:bg-muted/30"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground font-medium leading-snug">{q.query}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-xs text-muted-foreground">
                        Primary: {q.primaryEntity}
                      </span>
                      <span
                        className={`text-xs font-mono ${
                          q.confidence >= 0.85
                            ? "text-success"
                            : q.confidence >= 0.7
                              ? "text-warning"
                              : "text-muted-foreground"
                        }`}
                      >
                        {(q.confidence * 100).toFixed(0)}% confidence
                      </span>
                    </div>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 shrink-0 mt-0.5 transition-colors ${
                      selectedQuery?.id === q.id ? "text-success" : "text-muted-foreground group-hover:text-foreground"
                    }`}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Result panel */}
        {selectedQuery && (
          <div className="space-y-4">
            {/* Summary */}
            <div className="rounded-xl border border-success/20 bg-success/5 p-5">
              <div className="flex items-start justify-between gap-4 mb-3">
                <div>
                  <h2 className="font-semibold text-foreground mb-1">Analysis Result</h2>
                  <p className="text-xs text-muted-foreground">
                    Primary entity: {selectedQuery.primaryEntity}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs text-muted-foreground mb-0.5">Confidence</div>
                  <div
                    className={`font-mono font-bold text-lg ${
                      selectedQuery.confidence >= 0.85 ? "text-success" : "text-warning"
                    }`}
                  >
                    {(selectedQuery.confidence * 100).toFixed(0)}%
                  </div>
                </div>
              </div>
              <p className="text-sm text-foreground leading-relaxed">{selectedQuery.summary}</p>
            </div>

            {/* Propagation chain */}
            <div className="rounded-xl border border-border bg-card/40 p-5">
              <h3 className="font-semibold text-sm text-foreground mb-4">
                Causal Propagation Chain
              </h3>
              <div className="space-y-3">
                {selectedQuery.chain.map((step, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="flex flex-col items-center gap-1 shrink-0">
                      <div
                        className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-mono font-bold ${
                          i === 0
                            ? "border-destructive bg-destructive/20 text-destructive"
                            : "border-border bg-muted/30 text-muted-foreground"
                        }`}
                      >
                        {i + 1}
                      </div>
                      {i < selectedQuery.chain.length - 1 && (
                        <div className="w-px flex-1 bg-border min-h-4" />
                      )}
                    </div>
                    <div className="pb-4">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono text-muted-foreground">{step.degree}</span>
                        <span className="font-medium text-sm text-foreground">{step.entity}</span>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">{step.impact}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Affected tickers */}
            <div className="rounded-xl border border-border bg-card/40 p-5">
              <h3 className="font-semibold text-sm text-foreground mb-4">
                Affected Stocks · Estimated Impact
              </h3>
              <div className="space-y-3">
                {selectedQuery.affectedTickers.map((t) => (
                  <div key={t.ticker} className="flex items-center gap-3">
                    <span className="font-mono font-semibold text-sm text-foreground w-24 shrink-0">
                      {t.ticker}
                    </span>
                    <div className="flex-1 h-6 bg-muted/30 rounded overflow-hidden">
                      <div
                        className={`h-full rounded transition-all flex items-center px-2 ${
                          t.direction === "up"
                            ? "bg-success/30"
                            : t.direction === "down"
                              ? "bg-destructive/30"
                              : "bg-muted/50"
                        }`}
                        style={{ width: `${Math.min(100, Math.abs(parseInt(t.magnitude)) * 6)}%` }}
                      />
                    </div>
                    <div className="flex items-center gap-1 shrink-0 w-28 justify-end">
                      {t.direction === "up" ? (
                        <TrendingUp className="w-3.5 h-3.5 text-success" />
                      ) : t.direction === "down" ? (
                        <TrendingDown className="w-3.5 h-3.5 text-destructive" />
                      ) : null}
                      <span
                        className={`text-sm font-mono font-semibold ${
                          t.direction === "up"
                            ? "text-success"
                            : t.direction === "down"
                              ? "text-destructive"
                              : "text-muted-foreground"
                        }`}
                      >
                        {t.magnitude}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-4">
                * Estimated price movement range based on historical factor sensitivity analysis.
                Not financial advice.
              </p>
            </div>
          </div>
        )}

        {/* Empty state */}
        {!selectedQuery && (
          <div className="rounded-xl border border-border bg-card/40 p-12 text-center">
            <Search className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">
              Select an example query above or type your own to run a causal analysis.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

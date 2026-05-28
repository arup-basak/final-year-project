import Link from "next/link";
import React from "react";

export default function Home() {
  return (
    <main className="relative z-10 max-w-7xl mx-auto px-6 py-24 sm:py-32">
      {/* Hero Section */}
      <div className="flex flex-col items-center text-center mb-32 space-y-8">
        <div className="inline-flex items-center px-3 py-1 rounded-full border border-border bg-muted/50 backdrop-blur-sm text-xs font-medium text-success mb-4">
          <span className="w-2 h-2 rounded-full bg-success mr-2 animate-pulse"></span>
          System Operational
        </div>

        <h1 className="text-5xl sm:text-7xl md:text-8xl font-bold tracking-tight text-foreground">
          <span className="bg-clip-text text-transparent bg-gradient-to-b from-foreground via-foreground to-muted-foreground">
            MarketMind
          </span>
          <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-success to-emerald-600">
            India
          </span>
        </h1>

        <p className="max-w-2xl text-lg sm:text-xl text-muted-foreground leading-relaxed">
          The first{" "}
          <span className="text-foreground font-semibold">
            Causal Inference Engine
          </span>{" "}
          for the Indian Stock Market. Moving beyond news aggregation to
          contextual propagation and financial cognition.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 mt-8">
          <button className="px-8 py-4 rounded-lg bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-all active:scale-95">
            Request Access
          </button>
          <Link
            href="/docs"
            className="px-8 py-4 rounded-lg border border-border bg-secondary text-secondary-foreground font-semibold hover:bg-secondary/80 transition-all active:scale-95"
          >
            View Documentation
          </Link>
        </div>
      </div>

      {/* Bento Grid Features */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[minmax(200px,auto)]">
        {/* Feature 1: Ingestion Protocol */}
        <div className="md:col-span-2 p-8 rounded-2xl border border-border bg-card/40 backdrop-blur-md hover:border-primary/20 transition-colors group overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-foreground">
                The Ingestion Protocol
              </h3>
              <span className="text-xs font-mono text-muted-foreground">
                FILTER_NOISE
              </span>
            </div>
            <p className="text-muted-foreground mb-6 max-w-md">
              We implement a <strong>Semantic Density Score</strong> to filter
              out 90% of financial news noise. Only high-density events like RBI
              Repo Rate changes or specific ISIN mentions trigger the system.
            </p>
            {/* Abstract Visualization */}
            <div className="w-full h-32 rounded-lg border border-border bg-muted/50 p-4 font-mono text-xs text-success/80 overflow-hidden">
              <div className="flex justify-between border-b border-border pb-2 mb-2 text-muted-foreground">
                <span>SOURCE</span>
                <span>DENSITY</span>
                <span>ACTION</span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between opacity-50">
                  <span>Generic Market Wrap</span>
                  <span className="text-destructive">LOW (0.12)</span>
                  <span>DISCARD</span>
                </div>
                <div className="flex justify-between">
                  <span>RBI Repo Rate +25bps</span>
                  <span className="text-success">HIGH (0.94)</span>
                  <span>INGEST</span>
                </div>
                <div className="flex justify-between opacity-50">
                  <span>Sensex falls 200pts</span>
                  <span className="text-destructive">LOW (0.08)</span>
                  <span>DISCARD</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Feature 2: Knowledge Graph */}
        <div className="md:col-span-1 p-8 rounded-2xl border border-border bg-card/40 backdrop-blur-md hover:border-primary/20 transition-colors group relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-bl from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative z-10 h-full flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-foreground">
                Knowledge Graph
              </h3>
              <span className="text-xs font-mono text-muted-foreground">
                G(V, E)
              </span>
            </div>
            <p className="text-muted-foreground text-sm mb-4">
              Mapping the Indian Economy as a directed graph. Companies,
              Commodities, Macro Factors, and People are connected by weighted
              relationships.
            </p>
            <div className="flex-grow flex items-center justify-center">
              <div className="relative w-32 h-32">
                {/* Simple CSS Node Graph Representation */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3 h-3 bg-foreground rounded-full shadow-[0_0_10px_currentColor]" />
                <div className="absolute bottom-0 left-0 w-3 h-3 bg-muted-foreground rounded-full" />
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-muted-foreground rounded-full" />
                <svg className="absolute inset-0 w-full h-full pointer-events-none">
                  <line
                    x1="50%"
                    y1="5%"
                    x2="5%"
                    y2="95%"
                    stroke="currentColor"
                    strokeOpacity="0.2"
                    strokeWidth="1"
                  />
                  <line
                    x1="50%"
                    y1="5%"
                    x2="95%"
                    y2="95%"
                    stroke="currentColor"
                    strokeOpacity="0.2"
                    strokeWidth="1"
                  />
                  <line
                    x1="5%"
                    y1="95%"
                    x2="95%"
                    y2="95%"
                    stroke="currentColor"
                    strokeOpacity="0.2"
                    strokeWidth="1"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Feature 3: Propagation Algorithm */}
        <div className="md:col-span-1 p-8 rounded-2xl border border-border bg-card/40 backdrop-blur-md hover:border-primary/20 transition-colors group relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-foreground">
                Propagation
              </h3>
              <span className="text-xs font-mono text-muted-foreground">
                3RD_DEGREE
              </span>
            </div>
            <p className="text-muted-foreground text-sm mb-6">
              When a node vibrates, we propagate the shockwave. From direct
              impact to 2nd degree input costs and 3rd degree valuation context.
            </p>
            <div className="space-y-3 text-xs font-mono">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-destructive animate-ping" />
                <span className="text-foreground">Palm Oil Ban</span>
              </div>
              <div className="pl-3 border-l border-border ml-0.5 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">├─</span>
                  <span className="text-muted-foreground">
                    Adani Wilmar (Volatile)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">├─</span>
                  <span className="text-muted-foreground">
                    Britannia (Margin Pressure)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">└─</span>
                  <span className="text-muted-foreground">
                    Polyplex (Low Volume)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Feature 4: Narrative Consistency */}
        <div className="md:col-span-2 p-8 rounded-2xl border border-border bg-card/40 backdrop-blur-md hover:border-primary/20 transition-colors group relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-tl from-red-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative z-10 flex flex-col md:flex-row gap-8 items-center">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-foreground">
                  Narrative Consistency
                </h3>
                <span className="text-xs font-mono text-muted-foreground">
                  BULLSHIT_DETECTOR
                </span>
              </div>
              <p className="text-muted-foreground mb-4">
                Analysts track management credibility. MarketMind quantifies it.
                We track contradictions between management promises and actions
                over time.
              </p>
              <div className="inline-flex items-center px-3 py-1 rounded border border-destructive/30 bg-destructive/10 text-destructive text-xs font-mono">
                ⚠ Credibility Discount Detected
              </div>
            </div>
            <div className="w-full md:w-1/2 bg-muted/50 rounded-lg border border-border p-4 font-mono text-xs">
              <div className="mb-3 pb-3 border-b border-border">
                <div className="text-muted-foreground mb-1">Q1 Call</div>
                <div className="text-success">"We will not dilute equity."</div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">Q3 News</div>
                <div className="text-destructive">
                  "Board approves QIP for ₹2000 Cr."
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

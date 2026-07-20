export type SignalCategory =
  | "Macro"
  | "Earnings"
  | "Commodity"
  | "Regulatory"
  | "Credibility"
  | "Generic";

export type Signal = {
  id: string;
  time: string;
  headline: string;
  source: string;
  entities: string[];
  category: SignalCategory;
  density: number;
  action: "INGEST" | "DISCARD";
};

// ── Macro ──────────────────────────────────────────────────────────────────────

export type MacroIndicator = {
  id: string;
  label: string;
  category: "Monetary Policy" | "Forex & Flows" | "Commodities" | "Equity";
  value: string;
  delta: string;
  deltaSign: 1 | -1 | 0;
  impactNote: string;
};

export type PropagationChain = {
  id: number;
  trigger: string;
  severity: "high" | "medium" | "low";
  chain: { degree: string; node: string; impact: string }[];
};

// ── Knowledge Graph ────────────────────────────────────────────────────────────

export type GraphNode = {
  id: string;
  label: string;
  type: "commodity" | "macro" | "company" | "person" | "sector";
  x?: number;
  y?: number;
};

export type GraphEdge = {
  from: string;
  to: string;
  label: string;
  weight: number;
  direction: "positive" | "negative" | "neutral";
  kind: "factual" | "causal";
};

// ── Portfolio ──────────────────────────────────────────────────────────────────
// Holdings themselves are always live (fetched from the connected broker,
// never stored). Thesis fields are manually entered and DB-backed
// (ThesisNote) — undefined when the holder hasn't written one yet.

export type ThesisStatus = "intact" | "at-risk" | "broken";

// The manually-entered subset — this is exactly the shape stored in
// ThesisNote and returned by /api/portfolio/thesis.
export type ThesisFields = {
  sector?: string;
  thesis?: string;
  thesisBullets?: string[];
  targetPrice?: number;
  status?: ThesisStatus;
  statusReason?: string;
  thesisDate?: string;
};

export type ThesisNote = ThesisFields & { ticker: string };

export type PortfolioHolding = ThesisFields & {
  ticker: string;
  name?: string;
  exchange?: string;
  quantity: number;
  averagePrice: number;
  lastPrice: number;
  pnl: number;
  dayChangePct?: number;
};

// ── Research ───────────────────────────────────────────────────────────────────

export type ResearchSource = {
  title: string;
  uri: string;
};

export type GlobalMarket = {
  market: string;
  direction: "up" | "down" | "neutral";
  magnitude: string;
  mechanism: string;
};

export type IndiaExposure = {
  level: "high" | "medium" | "low";
  mechanism: string;
};

export type ResearchQuery = {
  id: number;
  query: string;
  primaryEntity: string;
  confidence: number;
  summary: string;
  chain: { degree: string; entity: string; impact: string }[];
  affectedTickers: { ticker: string; direction: "up" | "down" | "neutral"; magnitude: string }[];
  sources: ResearchSource[];
  relatedQueries: string[];
  queryType: "domestic" | "international";
  globalMarkets: GlobalMarket[];
  indiaExposure?: IndiaExposure;
};

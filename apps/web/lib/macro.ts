import type { MacroIndicator, PropagationChain } from "./mock-data";

export type MacroSectorImpactRow = {
  factor: string;
  banking: string;
  fmcg: string;
  auto: string;
  paint: string;
  it: string;
  metals: string;
};

export type MacroAlert = {
  id: string;
  title: string;
  severity: string;
  summary: string;
  tickers: string[];
};

export type MacroRatePoint = {
  month: string;
  rate: number;
  current?: boolean;
};

export type MacroPayload = {
  regime: "risk_on" | "risk_off" | "neutral";
  generatedAt: string;
  alerts: MacroAlert[];
  indicators: MacroIndicator[];
  sectorImpact: MacroSectorImpactRow[];
  propagationChains: PropagationChain[];
  rateTimeline: MacroRatePoint[];
};

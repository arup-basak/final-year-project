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

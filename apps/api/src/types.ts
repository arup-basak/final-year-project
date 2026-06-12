import { z } from "zod";

export const ChainStepSchema = z.object({
  degree: z.string(),
  entity: z.string(),
  impact: z.string(),
});

export const AffectedTickerSchema = z.object({
  ticker: z.string(),
  direction: z.enum(["up", "down", "neutral"]),
  magnitude: z.string(),
});

export const SourceSchema = z.object({
  title: z.string(),
  uri: z.string(),
});

export const GlobalMarketSchema = z.object({
  market: z.string(),
  direction: z.enum(["up", "down", "neutral"]),
  magnitude: z.string(),
  mechanism: z.string(),
});

export const IndiaExposureSchema = z.object({
  level: z.enum(["high", "medium", "low"]),
  mechanism: z.string(),
});

export const ResearchQuerySchema = z.object({
  id: z.number(),
  query: z.string(),
  primaryEntity: z.string(),
  confidence: z.number().min(0).max(1),
  summary: z.string(),
  chain: z.array(ChainStepSchema),
  affectedTickers: z.array(AffectedTickerSchema),
  sources: z.array(SourceSchema).default([]),
  relatedQueries: z.array(z.string()).default([]),
  queryType: z.enum(["domestic", "international"]).default("domestic"),
  globalMarkets: z.array(GlobalMarketSchema).default([]),
  indiaExposure: z.optional(IndiaExposureSchema),
});

export type Source = z.infer<typeof SourceSchema>;
export type GlobalMarket = z.infer<typeof GlobalMarketSchema>;
export type IndiaExposure = z.infer<typeof IndiaExposureSchema>;
export type ResearchQuery = z.infer<typeof ResearchQuerySchema>;

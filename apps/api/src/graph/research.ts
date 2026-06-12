import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { ResearchQuerySchema, type ResearchQuery } from "../types.js";

// ── Client ──────────────────────────────────────────────────────────────────
// One Gemini call grounds the query against live Google Search; a second call
// turns that grounded context into the structured causal analysis. Grounding
// (tools) and responseSchema can't be combined in a single request, so the
// flow is intentionally two steps.

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";

type GroundingSource = { title: string; uri: string };
type ContextResult = { context: string; sources: GroundingSource[] };
type HistoryEntry = { query: string; summary: string };

// ── Step 1: gatherContext ─────────────────────────────────────────────────────
// Grounded search — Gemini formulates its own queries and returns a synthesis
// of recent Indian-market news relevant to the causal question. Grounding
// metadata is extracted and returned alongside the context text.

const SEARCH_SYSTEM = `You are a financial news researcher for Indian equity markets.
Given a causal question, search for the most recent, relevant news, macro data, and
company specifics. Summarize the concrete facts (numbers, dates, named companies,
tickers, policy moves) that bear on the question. Be terse and factual — no analysis.`;

async function gatherContext(query: string): Promise<ContextResult> {
  try {
    const res = await ai.models.generateContent({
      model: MODEL,
      contents: query,
      config: {
        systemInstruction: SEARCH_SYSTEM,
        tools: [{ googleSearch: {} }],
        temperature: 0.2,
      },
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chunks: any[] = (res.candidates as any)?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const sources: GroundingSource[] = chunks
      .filter((c) => c?.web?.uri)
      .map((c) => ({ title: c.web.title ?? c.web.uri, uri: c.web.uri }));

    return { context: res.text?.trim() ?? "", sources };
  } catch (err) {
    // Grounding is best-effort context; fall back to model priors if it fails.
    console.error("Gemini grounded search failed:", err);
    return { context: "", sources: [] };
  }
}

// ── Step 2: generateAnalysis ──────────────────────────────────────────────────
// Structured output — no tools, responseSchema enforces the shape.

const ANALYSIS_SYSTEM = `You are a causal inference engine specializing in Indian equity markets.
Given a causal question about macroeconomic or commodity factors, produce a structured analysis
of how the trigger propagates through the Indian market ecosystem — covering first, second, and
third degree effects on specific listed companies and their stock prices.

Rules:
- Reference real NSE/BSE-listed Indian companies and their actual ticker symbols
- confidence (0–1) reflects how reliably the historical causal link is established
- chain must have 4–6 steps with degrees: "Trigger", "1st Degree", "2nd Degree", "3rd Degree"
- affectedTickers must list 4–6 tickers with realistic percentage impact ranges
- magnitude must be a range string like "+4 to +6%" or "-8 to -12%"
- Be specific about mechanisms (NIM, EBITDA bps, input cost, HRC realization, etc.)
- relatedQueries must always contain exactly 3 concise follow-up research questions
- Set queryType to "international" if the trigger is a global/external event (Fed decision, OPEC move, US/China macro, global commodity shock, geopolitical event); otherwise "domestic"
- For international queries: populate indiaExposure with a level (high/medium/low) and a one-sentence mechanism explaining India's sensitivity; populate globalMarkets with 4 entries covering US (S&P 500), Europe (Stoxx 600), China (CSI 300), and EM (MSCI EM) — each with direction, magnitude, and a one-line mechanism
- For domestic queries: leave globalMarkets empty and omit indiaExposure`;

// Native Gemini response schema (OpenAPI 3.0 subset). The parsed JSON is still
// validated against ResearchQuerySchema so the zod types stay authoritative.
const RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.NUMBER },
    query: { type: Type.STRING },
    primaryEntity: { type: Type.STRING },
    confidence: { type: Type.NUMBER },
    summary: { type: Type.STRING },
    chain: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          degree: { type: Type.STRING },
          entity: { type: Type.STRING },
          impact: { type: Type.STRING },
        },
        required: ["degree", "entity", "impact"],
      },
    },
    affectedTickers: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          ticker: { type: Type.STRING },
          direction: { type: Type.STRING, enum: ["up", "down", "neutral"] },
          magnitude: { type: Type.STRING },
        },
        required: ["ticker", "direction", "magnitude"],
      },
    },
    relatedQueries: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    queryType: { type: Type.STRING },
    globalMarkets: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          market:    { type: Type.STRING },
          direction: { type: Type.STRING, enum: ["up", "down", "neutral"] },
          magnitude: { type: Type.STRING },
          mechanism: { type: Type.STRING },
        },
        required: ["market", "direction", "magnitude", "mechanism"],
      },
    },
    indiaExposure: {
      type: Type.OBJECT,
      properties: {
        level:     { type: Type.STRING, enum: ["high", "medium", "low"] },
        mechanism: { type: Type.STRING },
      },
      required: ["level", "mechanism"],
    },
  },
  required: [
    "id",
    "query",
    "primaryEntity",
    "confidence",
    "summary",
    "chain",
    "affectedTickers",
    "relatedQueries",
    "queryType",
  ],
};

async function generateAnalysis(
  query: string,
  context: string,
  history?: HistoryEntry[],
): Promise<ResearchQuery> {
  const priorContext =
    history && history.length > 0
      ? `\n\nPrior conversation context:\n${history
          .map((h, i) => `[${i + 1}] Q: ${h.query}\n    Summary: ${h.summary}`)
          .join("\n")}\n`
      : "";

  const userContent = context
    ? `Recent market context:\n${context}${priorContext}\n\nQuery: ${query}`
    : `${priorContext}Query: ${query}`;

  const res = await ai.models.generateContent({
    model: MODEL,
    contents: userContent,
    config: {
      systemInstruction: ANALYSIS_SYSTEM,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
      temperature: 0.3,
    },
  });

  const raw = res.text;
  if (!raw) throw new Error("Gemini returned no structured output");

  return ResearchQuerySchema.parse(JSON.parse(raw));
}

// ── Orchestration ─────────────────────────────────────────────────────────────

export async function runResearch(
  query: string,
  history?: HistoryEntry[],
): Promise<ResearchQuery> {
  const { context, sources } = await gatherContext(query);
  const result = await generateAnalysis(query, context, history);
  // Override sources with grounded URLs from Step 1 — Step 2 has no tools and cannot produce real URLs.
  if (sources.length > 0) result.sources = sources;
  return result;
}

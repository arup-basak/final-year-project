import { prisma } from "./client.js";

// ---------------------------------------------------------------------------
// Catalog-only seed. This defines *what* indicators exist and their curated
// metadata (category/unit/source/impactNote) — it does NOT write any
// MacroObservation rows. Real observations (numericValue/displayValue/delta)
// come from the ingest-macro job (apps/jobs/src/jobs/ingest-macro.ts), which
// pulls live numbers from NSE, RBI, EIA, GoldAPI, and Yahoo Finance.
//
// `gsec_10y`, `liquidity`, `palm_oil`, and `hrc_steel` are kept in the
// catalog so the UI has a row to render, but currently receive no automated
// observations — no free programmatic source exists for them (see
// ingest-macro.ts).
//
// Sector impact rows, propagation chains, and alerts used to be seeded here
// as static curated content — removed because they never changed after the
// initial seed regardless of real market moves. That content is now computed
// at request time in apps/web/lib/macro-engine.ts from live observations plus
// the causal knowledge graph (see seed-kg.ts).
// ---------------------------------------------------------------------------

const indicators = [
  {
    id: "repo_rate",
    label: "RBI Repo Rate",
    category: "Monetary Policy",
    unit: "%",
    source: "RBI",
    displayOrder: 10,
    impactNote:
      "Positive for banks, negative for borrowers & rate-sensitive sectors",
  },
  {
    id: "crr",
    label: "Cash Reserve Ratio",
    category: "Monetary Policy",
    unit: "%",
    source: "RBI",
    displayOrder: 20,
    impactNote: "Neutral. Liquidity broadly stable.",
  },
  {
    id: "gsec_10y",
    label: "10Y G-Sec Yield",
    category: "Monetary Policy",
    unit: "%",
    source: "CCIL/RBI/FBIL",
    displayOrder: 30,
    impactNote: "Rising yields → mark-to-market losses on AFS book for banks",
  },
  {
    id: "liquidity",
    label: "System Liquidity",
    category: "Monetary Policy",
    unit: "INR crore",
    source: "RBI",
    displayOrder: 40,
    impactNote: "Deficit liquidity pushes up short-term rates (CP, CD)",
  },
  {
    id: "usd_inr",
    label: "USD / INR",
    category: "Forex & Flows",
    unit: "INR",
    source: "Yahoo Finance / RBI reference rate",
    displayOrder: 50,
    impactNote:
      "Rupee weakening: positive for IT exporters, negative for oil importers",
  },
  {
    id: "fii_flows",
    label: "FII Net Flows",
    category: "Forex & Flows",
    unit: "INR crore",
    source: "NSE",
    displayOrder: 60,
    impactNote: "Sustained FII outflow → pressure on mid/smallcap valuations",
  },
  {
    id: "dii_flows",
    label: "DII Net Flows",
    category: "Forex & Flows",
    unit: "INR crore",
    source: "NSE",
    displayOrder: 70,
    impactNote: "Domestic SIP inflows cushioning FII sell-off",
  },
  {
    id: "crude",
    label: "Brent Crude",
    category: "Commodities",
    unit: "USD/bbl",
    source: "EIA / Yahoo Finance",
    displayOrder: 80,
    impactNote:
      "Paints, FMCG, Aviation most impacted. Every $10 = ~₹4,000 Cr fuel subsidy burden",
  },
  {
    id: "palm_oil",
    label: "Palm Oil (MYR)",
    category: "Commodities",
    unit: "MYR/tonne",
    source: "Bursa Malaysia",
    displayOrder: 90,
    impactNote:
      "Indonesia ban adds 8-10% to FMCG input costs for biscuits, noodles, soaps",
  },
  {
    id: "hrc_steel",
    label: "HRC Steel (India)",
    category: "Commodities",
    unit: "INR/tonne",
    source: "SteelMint",
    displayOrder: 100,
    impactNote:
      "Softening on Chinese import pressure. Auto OEMs benefit from lower raw mat cost",
  },
  {
    id: "gold",
    label: "Gold",
    category: "Commodities",
    unit: "INR/10g",
    source: "GoldAPI.io (spot) / Yahoo Finance",
    displayOrder: 110,
    impactNote:
      "Risk-off demand driving gold. Positive for Titan, Kalyan Jewellers",
  },
  {
    id: "nifty50",
    label: "Nifty 50",
    category: "Equity",
    unit: "index",
    source: "NSE / Yahoo Finance",
    displayOrder: 120,
    impactNote: "Broad market under pressure from macro headwinds",
  },
  {
    id: "nifty_bank",
    label: "Nifty Bank",
    category: "Equity",
    unit: "index",
    source: "NSE / Yahoo Finance",
    displayOrder: 130,
    impactNote: "Outperforming on RBI rate hike tailwind for NIMs",
  },
  {
    id: "india_vix",
    label: "India VIX",
    category: "Equity",
    unit: "index",
    source: "NSE / Yahoo Finance",
    displayOrder: 140,
    impactNote:
      "Rising VIX signals near-term uncertainty. Options writers cautious.",
  },
] as const;

async function seedMacro() {
  for (const indicator of indicators) {
    await prisma.macroIndicator.upsert({
      where: { id: indicator.id },
      create: {
        id: indicator.id,
        label: indicator.label,
        category: indicator.category,
        unit: indicator.unit,
        source: indicator.source,
        displayOrder: indicator.displayOrder,
        impactNote: indicator.impactNote,
      },
      update: {
        label: indicator.label,
        category: indicator.category,
        unit: indicator.unit,
        source: indicator.source,
        displayOrder: indicator.displayOrder,
        impactNote: indicator.impactNote,
      },
    });
    // No MacroObservation written here — real readings come from the
    // ingest-macro job (apps/jobs), which fetches live values and appends
    // observations over time.
  }
}

seedMacro()
  .then(async () => {
    console.log("Macro monitor seed complete");
    await prisma.$disconnect();
  })
  .catch(async (err) => {
    console.error("Macro monitor seed failed", err);
    await prisma.$disconnect();
    process.exit(1);
  });

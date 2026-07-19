import { prisma } from "./client.js";

const observedAt = new Date("2026-07-15T03:30:00.000Z");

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
    numericValue: "6.75",
    displayValue: "6.75%",
    delta: "+25bps",
    deltaSign: -1,
  },
  {
    id: "crr",
    label: "Cash Reserve Ratio",
    category: "Monetary Policy",
    unit: "%",
    source: "RBI",
    displayOrder: 20,
    impactNote: "Neutral. Liquidity broadly stable.",
    numericValue: "4.00",
    displayValue: "4.00%",
    delta: "Unchanged",
    deltaSign: 0,
  },
  {
    id: "gsec_10y",
    label: "10Y G-Sec Yield",
    category: "Monetary Policy",
    unit: "%",
    source: "CCIL/RBI",
    displayOrder: 30,
    impactNote: "Rising yields → mark-to-market losses on AFS book for banks",
    numericValue: "7.18",
    displayValue: "7.18%",
    delta: "+6bps",
    deltaSign: -1,
  },
  {
    id: "liquidity",
    label: "System Liquidity",
    category: "Monetary Policy",
    unit: "INR crore",
    source: "RBI",
    displayOrder: 40,
    impactNote: "Deficit liquidity pushes up short-term rates (CP, CD)",
    numericValue: "-120000",
    displayValue: "₹-1.2L Cr",
    delta: "Tightening",
    deltaSign: -1,
  },
  {
    id: "usd_inr",
    label: "USD / INR",
    category: "Forex & Flows",
    unit: "INR",
    source: "RBI reference rate",
    displayOrder: 50,
    impactNote:
      "Rupee weakening: positive for IT exporters, negative for oil importers",
    numericValue: "83.42",
    displayValue: "83.42",
    delta: "+0.18",
    deltaSign: -1,
  },
  {
    id: "fii_flows",
    label: "FII Net Flows",
    category: "Forex & Flows",
    unit: "INR crore",
    source: "NSDL",
    displayOrder: 60,
    impactNote: "Sustained FII outflow → pressure on mid/smallcap valuations",
    numericValue: "-2840",
    displayValue: "₹-2,840 Cr",
    delta: "3rd day sell",
    deltaSign: -1,
  },
  {
    id: "dii_flows",
    label: "DII Net Flows",
    category: "Forex & Flows",
    unit: "INR crore",
    source: "NSE",
    displayOrder: 70,
    impactNote: "Domestic SIP inflows cushioning FII sell-off",
    numericValue: "1920",
    displayValue: "₹+1,920 Cr",
    delta: "Buying",
    deltaSign: 1,
  },
  {
    id: "crude",
    label: "Brent Crude",
    category: "Commodities",
    unit: "USD/bbl",
    source: "ICE",
    displayOrder: 80,
    impactNote:
      "Paints, FMCG, Aviation most impacted. Every $10 = ~₹4,000 Cr fuel subsidy burden",
    numericValue: "89.2",
    displayValue: "$89.2 / bbl",
    delta: "+$1.4",
    deltaSign: -1,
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
    numericValue: "3840",
    displayValue: "3,840 / tonne",
    delta: "+2.1%",
    deltaSign: -1,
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
    numericValue: "56500",
    displayValue: "₹56,500 / tonne",
    delta: "-1.2%",
    deltaSign: 1,
  },
  {
    id: "gold",
    label: "Gold",
    category: "Commodities",
    unit: "INR/10g",
    source: "IBJA",
    displayOrder: 110,
    impactNote:
      "Risk-off demand driving gold. Positive for Titan, Kalyan Jewellers",
    numericValue: "72450",
    displayValue: "₹72,450 / 10g",
    delta: "+0.4%",
    deltaSign: -1,
  },
  {
    id: "nifty50",
    label: "Nifty 50",
    category: "Equity",
    unit: "index",
    source: "NSE",
    displayOrder: 120,
    impactNote: "Broad market under pressure from macro headwinds",
    numericValue: "24310",
    displayValue: "24,310",
    delta: "-0.8%",
    deltaSign: -1,
  },
  {
    id: "nifty_bank",
    label: "Nifty Bank",
    category: "Equity",
    unit: "index",
    source: "NSE",
    displayOrder: 130,
    impactNote: "Outperforming on RBI rate hike tailwind for NIMs",
    numericValue: "52180",
    displayValue: "52,180",
    delta: "+0.4%",
    deltaSign: 1,
  },
  {
    id: "india_vix",
    label: "India VIX",
    category: "Equity",
    unit: "index",
    source: "NSE",
    displayOrder: 140,
    impactNote:
      "Rising VIX signals near-term uncertainty. Options writers cautious.",
    numericValue: "14.2",
    displayValue: "14.2",
    delta: "+1.1",
    deltaSign: -1,
  },
] as const;

const sectors = ["Banking", "FMCG", "Auto", "Paint", "IT", "Metals"] as const;

const impactRows = [
  { factor: "RBI +25bps", values: ["+++", "-", "--", "-", "~", "-"] },
  { factor: "Crude +$5", values: ["-", "--", "--", "---", "~", "-"] },
  { factor: "Rupee -50p", values: ["-", "-", "--", "--", "+++", "+"] },
  { factor: "Steel Dumping", values: ["~", "~", "++", "~", "~", "---"] },
  { factor: "Palm Oil +15%", values: ["~", "---", "~", "-", "~", "~"] },
  { factor: "FII Outflow", values: ["--", "-", "-", "-", "--", "--"] },
] as const;

const propagationChains = [
  {
    id: "crude-89",
    trigger: "Crude Oil → $89/barrel",
    severity: "high",
    sortOrder: 10,
    steps: [
      {
        degree: "1st",
        node: "Adani Wilmar",
        impact: "Edible oil input cost up 12% → gross margin -200bps",
      },
      {
        degree: "2nd",
        node: "Asian Paints / Berger",
        impact: "VAM & TiO2 cost rises → EBITDA margin guidance cut 200bps",
      },
      {
        degree: "3rd",
        node: "Polyplex / UFlex",
        impact:
          "FMCG volume risk if OEMs raise prices → packaging demand softens 5-8%",
      },
    ],
  },
  {
    id: "repo-25bps",
    trigger: "RBI Repo Rate +25bps",
    severity: "high",
    sortOrder: 20,
    steps: [
      {
        degree: "1st",
        node: "HDFC Bank / Axis Bank",
        impact: "Floating rate book reprices → NIM expands 15-20bps",
      },
      {
        degree: "2nd",
        node: "Bajaj Finance / Muthoot",
        impact: "Borrowing cost rises → NIM compression -10-15bps for NBFCs",
      },
      {
        degree: "3rd",
        node: "Auto Sector (Maruti, Tata Motors)",
        impact: "EMI affordability drops → H2 retail volume risk 3-5%",
      },
    ],
  },
] as const;

const signals = [
  {
    id: "risk-off",
    title: "Risk-Off Environment Detected",
    severity: "warning",
    summary:
      "Hawkish RBI stance + rising crude oil prices create a dual headwind. FII selling for 3rd consecutive session. System recommends elevated vigilance on rate-sensitive and import-dependent portfolio positions.",
    tickers: ["ASIANPAINT", "MARUTI", "BAJAJFIN", "TATASTEEL"],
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

    const existing = await prisma.macroObservation.findFirst({
      where: { indicatorId: indicator.id, observedAt },
      select: { id: true },
    });

    if (!existing) {
      await prisma.macroObservation.create({
        data: {
          indicatorId: indicator.id,
          numericValue: indicator.numericValue,
          displayValue: indicator.displayValue,
          delta: indicator.delta,
          deltaSign: indicator.deltaSign,
          observedAt,
        },
      });
    }
  }

  for (const row of impactRows) {
    for (const [index, sector] of sectors.entries()) {
      const id = `${row.factor.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}-${sector.toLowerCase()}`;
      await prisma.macroImpactRule.upsert({
        where: { id },
        create: {
          id,
          factor: row.factor,
          sector,
          impact: row.values[index],
        },
        update: {
          factor: row.factor,
          sector,
          impact: row.values[index],
        },
      });
    }
  }

  for (const chain of propagationChains) {
    await prisma.macroPropagationChain.upsert({
      where: { id: chain.id },
      create: chain,
      update: chain,
    });
  }

  for (const signal of signals) {
    await prisma.macroSignal.upsert({
      where: { id: signal.id },
      create: signal,
      update: signal,
    });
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

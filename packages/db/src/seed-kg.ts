import { prisma } from "./client.js";

const WIKIDATA_SPARQL = "https://query.wikidata.org/sparql";

type Binding = Record<string, { value: string }>;

async function sparql(query: string): Promise<Binding[]> {
  const url = new URL(WIKIDATA_SPARQL);
  url.searchParams.set("query", query);
  url.searchParams.set("format", "json");
  const res = await fetch(url.toString(), {
    headers: {
      Accept: "application/sparql-results+json",
      "User-Agent": "FinancialKnowledgeGraph/1.0 (educational research project)",
    },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`Wikidata SPARQL ${res.status}`);
  const data = (await res.json()) as { results: { bindings: Binding[] } };
  return data.results.bindings;
}

function qid(uri: string) {
  return uri.replace("http://www.wikidata.org/entity/", "");
}

function isRealLabel(label: string) {
  return label && !/^Q\d+$/.test(label) && label.length > 1;
}

// ── Commodity entities ────────────────────────────────────────────────────────

const COMMODITIES = [
  { externalId: "Q1175",   label: "Crude Oil",   aliases: ["Brent", "WTI"] },
  { externalId: "Q897",    label: "Gold" },
  { externalId: "Q208314", label: "Silver" },
  { externalId: "Q11427",  label: "Steel",       aliases: ["HRC"] },
  { externalId: "Q24925",  label: "Coal",        aliases: ["Thermal Coal"] },
  { externalId: "Q753",    label: "Copper" },
  { externalId: "Q40858",  label: "Natural Gas", aliases: ["CNG", "LNG"] },
  { externalId: "Q179630", label: "Palm Oil" },
];

// ── Macro entities ────────────────────────────────────────────────────────────

const MACROS = [
  { externalId: "MACRO_REPO",   label: "RBI Repo Rate" },
  { externalId: "MACRO_CPI",    label: "India CPI Inflation" },
  { externalId: "MACRO_USDINR", label: "USD/INR" },
  { externalId: "MACRO_GDP",    label: "India GDP Growth" },
  { externalId: "MACRO_CAD",    label: "Current Account Deficit" },
  { externalId: "MACRO_FISCAL", label: "Fiscal Deficit" },
  { externalId: "Q1128020",     label: "Reserve Bank of India", aliases: ["RBI"] },
];

// ── Curated sector entities ───────────────────────────────────────────────────

const SECTORS = [
  { externalId: "SECT_BANKING",   label: "Banking & Finance" },
  { externalId: "SECT_IT",        label: "IT Services" },
  { externalId: "SECT_ENERGY",    label: "Energy & Oil" },
  { externalId: "SECT_AUTO",      label: "Automobile" },
  { externalId: "SECT_FMCG",      label: "FMCG" },
  { externalId: "SECT_METAL",     label: "Metals & Mining" },
  { externalId: "SECT_PHARMA",    label: "Pharmaceuticals" },
  { externalId: "SECT_INFRA",     label: "Infrastructure" },
  { externalId: "SECT_TELECOM",   label: "Telecom" },
  { externalId: "SECT_PAINTS",    label: "Paints & Chemicals" },
];

// ── Top NSE/BSE companies with Wikidata QIDs and sector mapping ───────────────

type Company = {
  externalId: string; label: string; aliases?: string[];
  sector: string; ticker: string;
};

// NOTE: externalId is the *verified* Wikidata QID for each company (resolved via
// wbsearchentities + P17=India). Causal edges below reference companies by
// `ticker`, NOT by QID, so a wrong/changed QID can never silently break an edge.
const COMPANIES: Company[] = [
  { externalId: "Q908931",   label: "Reliance Industries",         sector: "SECT_ENERGY",  ticker: "RELIANCE",   aliases: ["RIL"] },
  { externalId: "Q13227919", label: "Tata Consultancy Services",   sector: "SECT_IT",      ticker: "TCS",        aliases: ["TCS"] },
  { externalId: "Q26989",    label: "Infosys",                     sector: "SECT_IT",      ticker: "INFY" },
  { externalId: "Q631047",   label: "HDFC Bank",                   sector: "SECT_BANKING", ticker: "HDFCBANK" },
  { externalId: "Q1653258",  label: "ICICI Bank",                  sector: "SECT_BANKING", ticker: "ICICIBANK" },
  { externalId: "Q1364176",  label: "Wipro",                       sector: "SECT_IT",      ticker: "WIPRO" },
  { externalId: "Q1340361",  label: "State Bank of India",         sector: "SECT_BANKING", ticker: "SBIN",       aliases: ["SBI"] },
  { externalId: "Q28171825", label: "Asian Paints",                sector: "SECT_PAINTS",  ticker: "ASIANPAINT" },
  { externalId: "Q963101",   label: "Tata Steel",                  sector: "SECT_METAL",   ticker: "TATASTEEL" },
  { externalId: "Q963718",   label: "Maruti Suzuki",               sector: "SECT_AUTO",    ticker: "MARUTI" },
  { externalId: "Q1430541",  label: "ONGC",                        sector: "SECT_ENERGY",  ticker: "ONGC" },
  { externalId: "Q2003549",  label: "Axis Bank",                   sector: "SECT_BANKING", ticker: "AXISBANK" },
  { externalId: "Q5629103",  label: "HCL Technologies",            sector: "SECT_IT",      ticker: "HCLTECH" },
  { externalId: "Q638231",   label: "Larsen & Toubro",             sector: "SECT_INFRA",   ticker: "LT",         aliases: ["L&T"] },
  { externalId: "Q3291801",  label: "Sun Pharmaceutical",          sector: "SECT_PHARMA",  ticker: "SUNPHARMA" },
  { externalId: "Q854867",   label: "Bharti Airtel",               sector: "SECT_TELECOM", ticker: "BHARTIARTL" },
  { externalId: "Q1619376",  label: "Hindustan Unilever",          sector: "SECT_FMCG",    ticker: "HINDUNILVR", aliases: ["HUL"] },
  { externalId: "Q1655008",  label: "ITC Limited",                 sector: "SECT_FMCG",    ticker: "ITC" },
  { externalId: "Q124976",   label: "Coal India",                  sector: "SECT_METAL",   ticker: "COALINDIA" },
  { externalId: "Q1967805",  label: "NTPC",                        sector: "SECT_ENERGY",  ticker: "NTPC" },
  { externalId: "Q7880419",  label: "UltraTech Cement",            sector: "SECT_INFRA",   ticker: "ULTRACEMCO" },
  { externalId: "Q6108978",  label: "JSW Steel",                   sector: "SECT_METAL",   ticker: "JSWSTEEL" },
  { externalId: "Q1131463",  label: "Tech Mahindra",               sector: "SECT_IT",      ticker: "TECHM" },
  { externalId: "Q104845552",label: "Nestlé India",                sector: "SECT_FMCG",    ticker: "NESTLEIND" },
  { externalId: "Q10910065", label: "Bajaj Auto",                  sector: "SECT_AUTO",    ticker: "BAJAJ-AUTO" },
  { externalId: "Q1613763",  label: "Hero MotoCorp",               sector: "SECT_AUTO",    ticker: "HEROMOTOCO" },
  { externalId: "Q28173355", label: "Bajaj Finance",               sector: "SECT_BANKING", ticker: "BAJFINANCE" },
  { externalId: "Q3536932",  label: "Titan Company",               sector: "SECT_FMCG",    ticker: "TITAN" },
  { externalId: "Q1619375",  label: "HPCL",                        sector: "SECT_ENERGY",  ticker: "HINDPETRO",  aliases: ["Hindustan Petroleum"] },
  { externalId: "Q854826",   label: "BPCL",                        sector: "SECT_ENERGY",  ticker: "BPCL",       aliases: ["Bharat Petroleum"] },
];

// ── Causal edges (economic first-principles) ──────────────────────────────────

type CausalEdge = {
  from: string; to: string; label: string;
  direction: "positive" | "negative" | "neutral";
  weight: number; evidence?: string;
};

// Macro ↔ Macro
const MACRO_MACRO_EDGES: CausalEdge[] = [
  {
    from: "Q1175", to: "MACRO_CPI",
    label: "Fuel price pass-through", direction: "positive", weight: 0.85,
    evidence: "Crude drives fuel prices which directly feed into transport and household CPI.",
  },
  {
    from: "Q1175", to: "MACRO_USDINR",
    label: "CAD widening", direction: "positive", weight: 0.75,
    evidence: "India imports ~85% of crude. Higher prices widen the current account deficit, weakening INR.",
  },
  {
    from: "Q1175", to: "MACRO_FISCAL",
    label: "Subsidy burden", direction: "positive", weight: 0.65,
    evidence: "Higher crude raises LPG/kerosene subsidy spending, widening fiscal deficit.",
  },
  {
    from: "Q1175", to: "MACRO_CAD",
    label: "Import bill", direction: "positive", weight: 0.80,
    evidence: "Petroleum products are India's largest import category (~30% of total imports).",
  },
  {
    from: "MACRO_REPO", to: "MACRO_CPI",
    label: "Monetary tightening", direction: "negative", weight: 0.80,
    evidence: "Rate hikes reduce money supply and dampen demand-side inflation.",
  },
  {
    from: "MACRO_CPI", to: "MACRO_REPO",
    label: "RBI reaction function", direction: "positive", weight: 0.75,
    evidence: "Persistent CPI above 6% typically triggers RBI rate action.",
  },
  {
    from: "MACRO_USDINR", to: "MACRO_CPI",
    label: "Imported inflation", direction: "positive", weight: 0.65,
    evidence: "Rupee depreciation raises cost of all dollar-denominated imports.",
  },
  {
    from: "Q40858", to: "MACRO_CPI",
    label: "Energy cost", direction: "positive", weight: 0.55,
    evidence: "Gas prices feed into fertiliser, CNG, and piped gas costs.",
  },
  {
    from: "Q24925", to: "MACRO_CPI",
    label: "Power cost pass-through", direction: "positive", weight: 0.50,
    evidence: "Coal is primary fuel for 70% of India's power generation.",
  },
  {
    from: "MACRO_GDP", to: "MACRO_FISCAL",
    label: "Tax revenue buoyancy", direction: "negative", weight: 0.60,
    evidence: "Higher nominal GDP improves tax collections, compressing deficit/GDP ratio.",
  },
  {
    from: "MACRO_CAD", to: "MACRO_USDINR",
    label: "BoP pressure", direction: "positive", weight: 0.70,
    evidence: "Sustained CAD requires dollar outflows, depreciating the rupee.",
  },
  {
    from: "Q897", to: "MACRO_CAD",
    label: "Gold import demand", direction: "positive", weight: 0.45,
    evidence: "Gold is India's 2nd-largest import item. Demand spikes widen CAD.",
  },
];

// Commodity/Macro → Company causal.
// `from` references commodities/macros by their externalId; `to` references
// companies by TICKER (resolved via the company ticker map in main()).
const MACRO_COMPANY_EDGES: CausalEdge[] = [
  { from: "Q1175",      to: "HINDPETRO",  label: "Margin squeeze",  direction: "negative", weight: 0.90, evidence: "HPCL's marketing margins are directly crushed by crude spikes when retail prices are controlled." },
  { from: "Q1175",      to: "BPCL",       label: "Margin squeeze",  direction: "negative", weight: 0.90, evidence: "BPCL faces same under-recovery pressure as HPCL on petrol/diesel sales." },
  { from: "Q1175",      to: "ASIANPAINT", label: "Input cost",      direction: "negative", weight: 0.80, evidence: "VAM and titanium dioxide (crude derivatives) are key paint raw materials." },
  { from: "Q1175",      to: "RELIANCE",   label: "Revenue uplift",  direction: "positive", weight: 0.85, evidence: "Reliance's E&P and refining segments benefit from higher crude prices." },
  { from: "Q1175",      to: "ONGC",       label: "Revenue uplift",  direction: "positive", weight: 0.85, evidence: "ONGC's netback realisation rises directly with crude prices." },
  { from: "Q11427",     to: "TATASTEEL",  label: "HRC realization", direction: "positive", weight: 0.85, evidence: "Tata Steel's domestic flat-steel prices track global HRC benchmark." },
  { from: "Q11427",     to: "JSWSTEEL",   label: "HRC realization", direction: "positive", weight: 0.85, evidence: "JSW Steel is heavily exposed to domestic HRC price cycles." },
  { from: "Q11427",     to: "MARUTI",     label: "Input cost",      direction: "negative", weight: 0.55, evidence: "Steel is the primary raw material for vehicles; cheaper steel lifts margins." },
  { from: "MACRO_REPO", to: "HDFCBANK",   label: "NIM expansion",   direction: "positive", weight: 0.90, evidence: "HDFC Bank's floating-rate loans reprice faster than deposits on rate hikes." },
  { from: "MACRO_REPO", to: "ICICIBANK",  label: "NIM expansion",   direction: "positive", weight: 0.85, evidence: "ICICI Bank benefits from higher yields in its retail loan book." },
  { from: "MACRO_REPO", to: "SBIN",       label: "NIM expansion",   direction: "positive", weight: 0.80, evidence: "SBI's MCLR rises with repo; large CASA base limits deposit cost increase." },
  { from: "MACRO_REPO", to: "AXISBANK",   label: "NIM expansion",   direction: "positive", weight: 0.80, evidence: "Axis Bank's NIM expands 10-15bps per 25bps rate hike typically." },
  { from: "MACRO_REPO", to: "BAJFINANCE", label: "CoF pressure",    direction: "negative", weight: 0.75, evidence: "Bajaj Finance funds itself in wholesale markets; cost of funds rises with rates." },
  { from: "MACRO_REPO", to: "MARUTI",     label: "EMI demand drag", direction: "negative", weight: 0.60, evidence: "Higher car loan EMIs dampen retail auto demand, especially entry-level." },
  { from: "MACRO_USDINR", to: "INFY",     label: "Revenue uplift",  direction: "positive", weight: 0.75, evidence: "Infosys earns ~70% revenue in USD; INR depreciation boosts reported earnings." },
  { from: "MACRO_USDINR", to: "TCS",      label: "Revenue uplift",  direction: "positive", weight: 0.75, evidence: "TCS earns majority of revenue offshore in USD/EUR/GBP." },
  { from: "MACRO_USDINR", to: "HCLTECH",  label: "Revenue uplift",  direction: "positive", weight: 0.70, evidence: "HCL Tech has ~80% offshore revenue; INR weakness is a tailwind." },
  { from: "MACRO_USDINR", to: "WIPRO",    label: "Revenue uplift",  direction: "positive", weight: 0.70, evidence: "Wipro's dollar revenue grows in INR terms on rupee depreciation." },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

async function upsertEntity(
  externalId: string,
  label: string,
  type: "commodity" | "macro" | "company" | "person" | "sector",
  aliases: string[] = [],
  source = "wikidata",
) {
  return prisma.entity.upsert({
    where: { externalId },
    create: { label, type, externalId, aliases, source },
    update: { label, aliases },
    select: { id: true, externalId: true },
  });
}

async function upsertRelation(
  fromId: string, toId: string,
  label: string,
  kind: "factual" | "causal",
  direction: "positive" | "negative" | "neutral",
  weight: number,
  source: string,
  evidence?: string,
) {
  return prisma.entityRelation.upsert({
    where: { fromId_toId_label_kind: { fromId, toId, label, kind } },
    create: { fromId, toId, label, kind, direction, weight, source, evidence },
    update: { direction, weight, evidence },
  });
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log("── Seeding knowledge graph ──────────────────────────────");

  // 0. Reset prior seeded rows so re-seeds are deterministic and don't leave
  //    behind entities keyed on old/incorrect externalIds. Only curated/wikidata
  //    rows are cleared; any future news-derived edges (source='news') survive.
  console.log("  [0/6] Clearing previously seeded graph rows…");
  await prisma.entityRelation.deleteMany({ where: { source: { in: ["curated", "wikidata"] } } });
  await prisma.entity.deleteMany({ where: { source: { in: ["curated", "wikidata"] } } });

  // 1. Commodity entities
  console.log("  [1/6] Commodities…");
  const commodityMap = new Map<string, string>();
  for (const c of COMMODITIES) {
    const row = await upsertEntity(c.externalId, c.label, "commodity", c.aliases ?? []);
    commodityMap.set(c.externalId, row.id);
  }

  // 2. Macro entities
  console.log("  [2/6] Macro indicators…");
  const macroMap = new Map<string, string>();
  for (const m of MACROS) {
    const row = await upsertEntity(m.externalId, m.label, "macro", m.aliases ?? []);
    macroMap.set(m.externalId, row.id);
  }

  // 3. Sector entities
  console.log("  [3/6] Sectors…");
  const sectorMap = new Map<string, string>();
  for (const s of SECTORS) {
    const row = await upsertEntity(s.externalId, s.label, "sector", [], "curated");
    sectorMap.set(s.externalId, row.id);
  }

  // 4. Company entities
  console.log("  [4/6] Companies (curated top-30)…");
  const companyMap = new Map<string, string>();       // keyed by Wikidata QID
  const companyTickerMap = new Map<string, string>(); // keyed by ticker
  for (const c of COMPANIES) {
    const row = await upsertEntity(c.externalId, c.label, "company", [c.ticker, ...(c.aliases ?? [])]);
    companyMap.set(c.externalId, row.id);
    companyTickerMap.set(c.ticker, row.id);
  }

  // Combined lookup table. Commodities/macros/sectors resolve by externalId;
  // companies resolve by ticker (and QID) so causal edges stay QID-independent.
  const allMap = new Map([...commodityMap, ...macroMap, ...sectorMap, ...companyMap, ...companyTickerMap]);

  // 5. Factual relations: company → sector
  console.log("  [5/6] Factual edges (company → sector)…");
  let factualCount = 0;
  for (const c of COMPANIES) {
    const fromId = companyMap.get(c.externalId);
    const toId = sectorMap.get(c.sector);
    if (!fromId || !toId) continue;
    await upsertRelation(fromId, toId, "belongs to sector", "factual", "neutral", 1.0, "curated");
    factualCount++;
  }

  // Try Wikidata to augment with person (CEO) relations
  console.log("  fetching CEO data from Wikidata (best-effort)…");
  try {
    const CEO_QIDS = COMPANIES.map((c) => `wd:${c.externalId}`).join(" ");
    const ceoRows = await sparql(`
      SELECT DISTINCT ?company ?ceo ?ceoLabel WHERE {
        VALUES ?company { ${CEO_QIDS} }
        ?company wdt:P169 ?ceo .
        SERVICE wikibase:label { bd:serviceParam wikibase:language "en" }
      }
      LIMIT 100
    `.trim());

    for (const row of ceoRows) {
      const compQid = qid(row.company?.value ?? "");
      const ceoQid = qid(row.ceo?.value ?? "");
      const ceoLabel = row.ceoLabel?.value ?? "";
      if (!compQid || !ceoQid || !isRealLabel(ceoLabel)) continue;

      const personRow = await upsertEntity(ceoQid, ceoLabel, "person");
      const fromId = companyMap.get(compQid);
      if (!fromId) continue;
      await upsertRelation(fromId, personRow.id, "has CEO", "factual", "neutral", 1.0, "wikidata");
      factualCount++;
    }
    console.log(`    CEO data augmented (${ceoRows.length} rows)`);
  } catch {
    console.log("    Wikidata CEO fetch skipped (not critical)");
  }

  console.log(`    ${factualCount} factual edges upserted`);

  // 6. Curated causal edges
  console.log("  [6/6] Causal edges…");
  let causalCount = 0;
  const allEdges = [...MACRO_MACRO_EDGES, ...MACRO_COMPANY_EDGES];
  for (const e of allEdges) {
    const fromId = allMap.get(e.from);
    const toId = allMap.get(e.to);
    if (!fromId || !toId) {
      console.warn(`    skipped ${e.from}→${e.to}: entity not found`);
      continue;
    }
    await upsertRelation(fromId, toId, e.label, "causal", e.direction, e.weight, "curated", e.evidence);
    causalCount++;
  }
  console.log(`    ${causalCount} causal edges upserted`);

  const totalEntities = await prisma.entity.count();
  const totalRelations = await prisma.entityRelation.count();
  console.log(`\n✓ Done — ${totalEntities} entities, ${totalRelations} relations in DB`);
}

main()
  .catch((err) => { console.error(err); process.exit(1); })
  .finally(() => prisma.$disconnect());

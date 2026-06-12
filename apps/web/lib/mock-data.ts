export type SignalCategory =
  | "Macro"
  | "Earnings"
  | "Commodity"
  | "Regulatory"
  | "Credibility"
  | "Generic";

export type Signal = {
  id: number;
  time: string;
  source: string;
  headline: string;
  density: number;
  entities: string[];
  category: SignalCategory;
  action: "INGEST" | "DISCARD";
  isin?: string;
};

export type ThesisStatus = "intact" | "at-risk" | "broken";

export type PortfolioStock = {
  ticker: string;
  name: string;
  sector: string;
  bought: number;
  cmp: number;
  thesis: string;
  thesisBullets: string[];
  status: ThesisStatus;
  statusReason: string;
  targetPrice: number;
  marketCap: string;
  pe: number;
  thesisDate: string;
};

export type MacroIndicator = {
  id: string;
  label: string;
  category: "Monetary Policy" | "Forex & Flows" | "Commodities" | "Equity";
  value: string;
  delta: string;
  deltaSign: 1 | -1 | 0;
  impactNote: string;
};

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

export type PropagationChain = {
  id: number;
  trigger: string;
  severity: "high" | "medium" | "low";
  chain: { degree: string; node: string; impact: string }[];
};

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

// ── Signals ────────────────────────────────────────────────────────────────────

export const SIGNALS: Signal[] = [
  {
    id: 1,
    time: "09:42 AM",
    source: "RBI Monetary Policy",
    headline: "RBI raises Repo Rate by 25bps to 6.75%; flags sticky core inflation at 5.4%",
    density: 0.94,
    entities: ["HDFC Bank", "Axis Bank", "SBI", "Bajaj Finance"],
    category: "Macro",
    action: "INGEST",
  },
  {
    id: 2,
    time: "10:15 AM",
    source: "BSE Exchange Filing",
    headline: "Tata Steel Q1 PAT drops 28% YoY to ₹960 Cr; cuts FY25 volume guidance on Chinese dumping",
    density: 0.88,
    entities: ["Tata Steel", "JSW Steel", "Maruti Suzuki"],
    category: "Earnings",
    action: "INGEST",
    isin: "INE081A01020",
  },
  {
    id: 3,
    time: "10:31 AM",
    source: "Reuters / MCX",
    headline: "Brent Crude breaches $89/barrel; OPEC+ confirms 3-month supply cut extension",
    density: 0.82,
    entities: ["Asian Paints", "Berger Paints", "Pidilite", "Adani Wilmar"],
    category: "Commodity",
    action: "INGEST",
  },
  {
    id: 4,
    time: "10:48 AM",
    source: "MoneyControl",
    headline: "Sensex falls 350 points amid global cues; IT stocks weak",
    density: 0.11,
    entities: [],
    category: "Generic",
    action: "DISCARD",
  },
  {
    id: 5,
    time: "11:02 AM",
    source: "NSE Exchange Filing",
    headline: "Zomato Board approves ₹2,500 Cr QIP at ₹185/share; CEO had said 'no dilution' in Q1 call",
    density: 0.91,
    entities: ["Zomato"],
    category: "Credibility",
    action: "INGEST",
    isin: "INE758T01015",
  },
  {
    id: 6,
    time: "11:19 AM",
    source: "SEBI Circular",
    headline: "SEBI tightens F&O margin norms; ELM raised to 5% on index derivatives effective Oct 1",
    density: 0.76,
    entities: ["Angel One", "NSE", "BSE"],
    category: "Regulatory",
    action: "INGEST",
  },
  {
    id: 7,
    time: "11:34 AM",
    source: "Analyst Call Transcript",
    headline: "Asian Paints management lowers FY25 EBITDA margin guidance to 18-19% from 20-21% on crude pressure",
    density: 0.85,
    entities: ["Asian Paints"],
    category: "Earnings",
    action: "INGEST",
    isin: "INE021A01026",
  },
  {
    id: 8,
    time: "11:52 AM",
    source: "Indonesia Trade Ministry",
    headline: "Indonesia government bans refined palm oil exports for 60 days to control domestic prices",
    density: 0.79,
    entities: ["Adani Wilmar", "Britannia", "ITC", "Dabur"],
    category: "Commodity",
    action: "INGEST",
  },
  {
    id: 9,
    time: "12:05 PM",
    source: "ET Markets",
    headline: "Market Wrap: Bulls and Bears tug of war; indices end flat",
    density: 0.09,
    entities: [],
    category: "Generic",
    action: "DISCARD",
  },
  {
    id: 10,
    time: "12:18 PM",
    source: "HDFC Bank Analyst Day",
    headline: "HDFC Bank guides NIM expansion of 15-20bps post-merger on re-pricing of floating rate book",
    density: 0.83,
    entities: ["HDFC Bank"],
    category: "Earnings",
    action: "INGEST",
    isin: "INE040A01034",
  },
  {
    id: 11,
    time: "12:41 PM",
    source: "RBI Governor Speech",
    headline: "RBI Governor: 'Core inflation remains elevated; rate trajectory to stay restrictive'",
    density: 0.87,
    entities: ["HDFC Bank", "Axis Bank", "Bajaj Finance", "Muthoot Finance"],
    category: "Macro",
    action: "INGEST",
  },
  {
    id: 12,
    time: "01:10 PM",
    source: "SIAM Data Release",
    headline: "Maruti Suzuki July retail sales +8% MoM; Brezza and Fronx drive volumes; CNG mix at 32%",
    density: 0.72,
    entities: ["Maruti Suzuki"],
    category: "Earnings",
    action: "INGEST",
    isin: "INE585B01010",
  },
  {
    id: 13,
    time: "01:28 PM",
    source: "Business Today",
    headline: "Markets eye global cues; FII selling continues for 3rd day",
    density: 0.08,
    entities: [],
    category: "Generic",
    action: "DISCARD",
  },
  {
    id: 14,
    time: "01:45 PM",
    source: "Britannia Q1 Earnings",
    headline: "Britannia raises biscuit prices 4% to offset palm oil headwinds; volumes flat QoQ but holding",
    density: 0.77,
    entities: ["Britannia"],
    category: "Earnings",
    action: "INGEST",
    isin: "INE216A01030",
  },
  {
    id: 15,
    time: "02:02 PM",
    source: "RBI / FBIL",
    headline: "USD/INR touches 83.58 — 3-month high; RBI reportedly intervened at 83.60",
    density: 0.71,
    entities: ["Infosys", "TCS", "HCL Tech", "ONGC"],
    category: "Macro",
    action: "INGEST",
  },
  {
    id: 16,
    time: "02:19 PM",
    source: "Infosys Press Release",
    headline: "Infosys wins $220M TCV deal with European utilities major; 5-year managed services contract",
    density: 0.81,
    entities: ["Infosys", "Wipro", "HCL Tech"],
    category: "Earnings",
    action: "INGEST",
    isin: "INE009A01021",
  },
  {
    id: 17,
    time: "02:35 PM",
    source: "CNBC TV18",
    headline: "Markets close higher: Sensex up 120 pts, Nifty at 24,350",
    density: 0.06,
    entities: [],
    category: "Generic",
    action: "DISCARD",
  },
  {
    id: 18,
    time: "02:50 PM",
    source: "Ministry of Petroleum",
    headline: "ONGC gas price revised to $8.5/mmbtu for H2FY25; 12% increase from H1 price",
    density: 0.74,
    entities: ["ONGC", "Petronet LNG", "IGL", "Gujarat Gas"],
    category: "Regulatory",
    action: "INGEST",
    isin: "INE213A01029",
  },
  {
    id: 19,
    time: "03:05 PM",
    source: "Bajaj Finance Investor Update",
    headline: "Bajaj Finance AUM grows 32% YoY to ₹3.31L Cr; raises H2FY25 AUM guidance to ₹3.6L Cr",
    density: 0.78,
    entities: ["Bajaj Finance", "Bajaj Finserv"],
    category: "Earnings",
    action: "INGEST",
    isin: "INE296A01024",
  },
  {
    id: 20,
    time: "03:30 PM",
    source: "Mint",
    headline: "Indian markets outperform EM peers; analysts bullish on domestic consumption",
    density: 0.13,
    entities: [],
    category: "Generic",
    action: "DISCARD",
  },
];

// ── Portfolio ──────────────────────────────────────────────────────────────────

export const PORTFOLIO: PortfolioStock[] = [
  {
    ticker: "ASIANPAINT",
    name: "Asian Paints",
    sector: "Paints",
    bought: 2940,
    cmp: 2718,
    thesis: "Margin expansion via crude oil tailwinds + premiumisation drive in Tier-2/3 cities",
    thesisBullets: [
      "Crude oil softening → VAM/TiO2 input costs drop → 300bps EBITDA expansion",
      "Premium segment (Royale/Signature) growing 18% vs category 9%",
      "Strong distribution moat: 80K dealer network",
    ],
    status: "at-risk",
    statusReason: "Crude at $89 → key input VAM cost rising. Management cut margin guidance to 18-19% from 20-21%. Thesis pillar 1 weakening.",
    targetPrice: 3400,
    marketCap: "₹2.6L Cr",
    pe: 54.2,
    thesisDate: "2024-02-10",
  },
  {
    ticker: "HDFCBANK",
    name: "HDFC Bank",
    sector: "Banking",
    bought: 1620,
    cmp: 1705,
    thesis: "NIM expansion post-HDFC merger; rate sensitivity and asset quality normalization",
    thesisBullets: [
      "Floating rate book re-pricing → 15-20bps NIM gain over 4 quarters",
      "CASA ratio stabilization post-merger integration",
      "Credit cost normalization to 60-70bps from 80bps peak",
    ],
    status: "intact",
    statusReason: "RBI +25bps directly aligns with thesis. Management guided NIM expansion of 15-20bps. Thesis intact.",
    targetPrice: 2000,
    marketCap: "₹12.9L Cr",
    pe: 19.4,
    thesisDate: "2024-01-15",
  },
  {
    ticker: "ZOMATO",
    name: "Zomato",
    sector: "Consumer Internet",
    bought: 167,
    cmp: 198,
    thesis: "Path to structural profitability; food delivery + quick commerce operating leverage",
    thesisBullets: [
      "Adj. EBITDA breakeven achieved; now scaling to 5% margin",
      "Blinkit GMV growing 80% YoY with improving unit economics",
      "No equity dilution as per Q1 guidance → EPS not diluted",
    ],
    status: "broken",
    statusReason: "Board approved ₹2,500 Cr QIP directly contradicting CEO's 'no dilution' statement in Q1 call. Credibility discount flagged. EPS dilution ~3.5%.",
    targetPrice: 220,
    marketCap: "₹1.7L Cr",
    pe: 280,
    thesisDate: "2024-03-01",
  },
  {
    ticker: "TATASTEEL",
    name: "Tata Steel",
    sector: "Metals",
    bought: 142,
    cmp: 128,
    thesis: "India capacity ramp-up to 40 MTPA; UK restructuring completion; China margins recovery",
    thesisBullets: [
      "Kalinganagar Phase 2 adds 5 MTPA at ₹70K/tonne EBITDA",
      "UK turnaround saves ₹800 Cr/yr losses",
      "China reflation → global HRC prices recover",
    ],
    status: "at-risk",
    statusReason: "Q1 PAT -28% on Chinese steel dumping. Volume guidance cut. China reflation thesis not playing out. UK losses continue.",
    targetPrice: 175,
    marketCap: "₹1.6L Cr",
    pe: 22.1,
    thesisDate: "2024-01-28",
  },
  {
    ticker: "INFY",
    name: "Infosys",
    sector: "IT Services",
    bought: 1480,
    cmp: 1512,
    thesis: "Large deal momentum drives FY25 revenue ramp; BFSI and Energy verticals leading",
    thesisBullets: [
      "$3B+ large deal pipeline converting at 45% win rate",
      "BFSI spending normalizing post-SVB crisis",
      "Margin recovery to 21-22% via pyramid optimization",
    ],
    status: "intact",
    statusReason: "$220M TCV deal win confirms large deal pipeline thesis. No adverse events. FY25 guidance maintained.",
    targetPrice: 1800,
    marketCap: "₹6.3L Cr",
    pe: 26.8,
    thesisDate: "2024-02-20",
  },
  {
    ticker: "MARUTI",
    name: "Maruti Suzuki",
    sector: "Auto",
    bought: 10200,
    cmp: 9850,
    thesis: "SUV mix shift drives ASP improvement; CNG penetration creates pricing power in mass segment",
    thesisBullets: [
      "SUV segment now 55% of volumes vs 35% 3 years ago",
      "CNG vehicle share at 30%+ → insulated from petrol price moves",
      "Toyota alliance provides tech access without capex burden",
    ],
    status: "at-risk",
    statusReason: "Crude at $89 increases petrol prices → demand softness in entry-level. RBI rate hike adds EMI pressure. Monitor FY25 volume guidance.",
    targetPrice: 12000,
    marketCap: "₹3.0L Cr",
    pe: 27.4,
    thesisDate: "2024-02-05",
  },
  {
    ticker: "BRITANNIA",
    name: "Britannia Industries",
    sector: "FMCG",
    bought: 5400,
    cmp: 5620,
    thesis: "Premiumisation + distribution expansion; margins recovery as palm oil normalizes",
    thesisBullets: [
      "Premium biscuits (NutriChoice, Marie Gold) growing at 22%",
      "International expansion: ₹500 Cr revenue from Gulf/Africa by FY26",
      "Dairy vertical scaling → new revenue pillar",
    ],
    status: "intact",
    statusReason: "Price hike of 4% partially offsets palm oil headwind. Volume resilience shows brand strength. Thesis holding on balance.",
    targetPrice: 6500,
    marketCap: "₹1.4L Cr",
    pe: 54.8,
    thesisDate: "2024-03-10",
  },
  {
    ticker: "BAJAJFIN",
    name: "Bajaj Finance",
    sector: "NBFC",
    bought: 6800,
    cmp: 6450,
    thesis: "Consumer credit penetration in India; cross-sell moat via 80M customer base",
    thesisBullets: [
      "New customers per quarter: 3.5M — industry-leading acquisition",
      "EMI card business creating digital lock-in",
      "85%+ NPA coverage → balance sheet conservatism",
    ],
    status: "at-risk",
    statusReason: "RBI rate hike raises cost of funds. NIM compression risk if rate stays elevated. ALM mismatch could widen. Monitor Q2 NIM.",
    targetPrice: 8500,
    marketCap: "₹3.9L Cr",
    pe: 31.2,
    thesisDate: "2024-01-20",
  },
];

// ── Macro Indicators ───────────────────────────────────────────────────────────

export const MACRO_INDICATORS: MacroIndicator[] = [
  {
    id: "repo_rate",
    label: "RBI Repo Rate",
    category: "Monetary Policy",
    value: "6.75%",
    delta: "+25bps",
    deltaSign: -1,
    impactNote: "Positive for banks, negative for borrowers & rate-sensitive sectors",
  },
  {
    id: "crr",
    label: "Cash Reserve Ratio",
    category: "Monetary Policy",
    value: "4.00%",
    delta: "Unchanged",
    deltaSign: 0,
    impactNote: "Neutral. Liquidity broadly stable.",
  },
  {
    id: "gsec_10y",
    label: "10Y G-Sec Yield",
    category: "Monetary Policy",
    value: "7.18%",
    delta: "+6bps",
    deltaSign: -1,
    impactNote: "Rising yields → mark-to-market losses on AFS book for banks",
  },
  {
    id: "liquidity",
    label: "System Liquidity",
    category: "Monetary Policy",
    value: "₹-1.2L Cr",
    delta: "Tightening",
    deltaSign: -1,
    impactNote: "Deficit liquidity pushes up short-term rates (CP, CD)",
  },
  {
    id: "usd_inr",
    label: "USD / INR",
    category: "Forex & Flows",
    value: "83.42",
    delta: "+0.18",
    deltaSign: -1,
    impactNote: "Rupee weakening: positive for IT exporters, negative for oil importers",
  },
  {
    id: "eur_inr",
    label: "EUR / INR",
    category: "Forex & Flows",
    value: "90.15",
    delta: "+0.25",
    deltaSign: -1,
    impactNote: "Euro strength adds to import cost for European machinery buyers",
  },
  {
    id: "fii_flows",
    label: "FII Net Flows",
    category: "Forex & Flows",
    value: "₹-2,840 Cr",
    delta: "3rd day sell",
    deltaSign: -1,
    impactNote: "Sustained FII outflow → pressure on mid/smallcap valuations",
  },
  {
    id: "dii_flows",
    label: "DII Net Flows",
    category: "Forex & Flows",
    value: "₹+1,920 Cr",
    delta: "Buying",
    deltaSign: 1,
    impactNote: "Domestic SIP inflows cushioning FII sell-off",
  },
  {
    id: "crude",
    label: "Brent Crude",
    category: "Commodities",
    value: "$89.2 / bbl",
    delta: "+$1.4",
    deltaSign: -1,
    impactNote: "Paints, FMCG, Aviation most impacted. Every $10 = ~₹4,000 Cr fuel subsidy burden",
  },
  {
    id: "palm_oil",
    label: "Palm Oil (MYR)",
    category: "Commodities",
    value: "3,840 / tonne",
    delta: "+2.1%",
    deltaSign: -1,
    impactNote: "Indonesia ban adds 8-10% to FMCG input costs for biscuits, noodles, soaps",
  },
  {
    id: "hrc_steel",
    label: "HRC Steel (India)",
    category: "Commodities",
    value: "₹56,500 / tonne",
    delta: "-1.2%",
    deltaSign: 1,
    impactNote: "Softening on Chinese import pressure. Auto OEMs benefit from lower raw mat cost",
  },
  {
    id: "gold",
    label: "Gold",
    category: "Commodities",
    value: "₹72,450 / 10g",
    delta: "+0.4%",
    deltaSign: -1,
    impactNote: "Risk-off demand driving gold. Positive for Titan, Kalyan Jewellers",
  },
  {
    id: "nifty50",
    label: "Nifty 50",
    category: "Equity",
    value: "24,310",
    delta: "-0.8%",
    deltaSign: -1,
    impactNote: "Broad market under pressure from macro headwinds",
  },
  {
    id: "nifty_bank",
    label: "Nifty Bank",
    category: "Equity",
    value: "52,180",
    delta: "+0.4%",
    deltaSign: 1,
    impactNote: "Outperforming on RBI rate hike tailwind for NIMs",
  },
  {
    id: "india_vix",
    label: "India VIX",
    category: "Equity",
    value: "14.2",
    delta: "+1.1",
    deltaSign: -1,
    impactNote: "Rising VIX signals near-term uncertainty. Options writers cautious.",
  },
  {
    id: "sensex",
    label: "Sensex",
    category: "Equity",
    value: "79,840",
    delta: "-0.7%",
    deltaSign: -1,
    impactNote: "Broad weakness. Heavy-weights: Reliance, HDFC Bank diverging.",
  },
];

// ── Propagation Chains ─────────────────────────────────────────────────────────

export const PROPAGATION: PropagationChain[] = [
  {
    id: 1,
    trigger: "Crude Oil → $89/barrel",
    severity: "high",
    chain: [
      { degree: "1st", node: "Adani Wilmar", impact: "Edible oil input cost up 12% → gross margin -200bps" },
      { degree: "2nd", node: "Asian Paints / Berger", impact: "VAM & TiO2 cost rises → EBITDA margin guidance cut 200bps" },
      { degree: "3rd", node: "Polyplex / UFlex", impact: "FMCG volume risk if OEMs raise prices → packaging demand softens 5-8%" },
    ],
  },
  {
    id: 2,
    trigger: "RBI Repo Rate +25bps",
    severity: "high",
    chain: [
      { degree: "1st", node: "HDFC Bank / Axis Bank", impact: "Floating rate book reprices → NIM expands 15-20bps" },
      { degree: "2nd", node: "Bajaj Finance / Muthoot", impact: "Borrowing cost rises → NIM compression -10-15bps for NBFCs" },
      { degree: "3rd", node: "Auto Sector (Maruti, Tata Motors)", impact: "EMI affordability drops → H2 retail volume risk 3-5%" },
    ],
  },
  {
    id: 3,
    trigger: "Indonesia Palm Oil Export Ban",
    severity: "medium",
    chain: [
      { degree: "1st", node: "Adani Wilmar", impact: "Primary input shortage → edible oil prices spike 15-20%" },
      { degree: "2nd", node: "Britannia / ITC / Dabur", impact: "Cookie, soap input cost +8-10% → either margin hit or volume risk from price hike" },
      { degree: "3rd", node: "Polyplex / Huhtamaki", impact: "If FMCG companies cut SKU count → flexible packaging demand slows" },
    ],
  },
  {
    id: 4,
    trigger: "Chinese Steel Dumping Continues",
    severity: "medium",
    chain: [
      { degree: "1st", node: "Tata Steel / JSW Steel", impact: "HRC realization pressure → EBITDA/tonne drops ₹2,000-3,000" },
      { degree: "2nd", node: "Maruti Suzuki / M&M", impact: "Lower raw material cost → 50-80bps margin tailwind for OEMs" },
      { degree: "3rd", node: "Auto Ancillaries (Motherson, Endurance)", impact: "OEM production stabilizes → ancillary volume normalizes" },
    ],
  },
];

// ── Knowledge Graph ────────────────────────────────────────────────────────────

export const GRAPH_NODES: GraphNode[] = [
  { id: "crude_oil",      label: "Crude Oil",       type: "commodity", x: 90,  y: 72  },
  { id: "palm_oil",       label: "Palm Oil",         type: "commodity", x: 240, y: 72  },
  { id: "rbi_rate",       label: "RBI Repo Rate",    type: "macro",     x: 450, y: 55  },
  { id: "china_dumping",  label: "China Dumping",    type: "macro",     x: 670, y: 72  },
  { id: "usd_inr",        label: "USD/INR",          type: "macro",     x: 810, y: 105 },
  { id: "asian_paints",   label: "Asian Paints",     type: "company",   x: 60,  y: 235 },
  { id: "adani_wilmar",   label: "Adani Wilmar",     type: "company",   x: 200, y: 220 },
  { id: "britannia",      label: "Britannia",        type: "company",   x: 340, y: 235 },
  { id: "hdfc_bank",      label: "HDFC Bank",        type: "company",   x: 490, y: 215 },
  { id: "axis_bank",      label: "Axis Bank",        type: "company",   x: 600, y: 255 },
  { id: "bajaj_finance",  label: "Bajaj Finance",    type: "company",   x: 540, y: 370 },
  { id: "tata_steel",     label: "Tata Steel",       type: "company",   x: 690, y: 210 },
  { id: "infy",           label: "Infosys",          type: "company",   x: 820, y: 240 },
  { id: "maruti",         label: "Maruti Suzuki",    type: "company",   x: 390, y: 390 },
  { id: "berger_paints",  label: "Berger Paints",    type: "company",   x: 140, y: 355 },
  { id: "zomato",         label: "Zomato",           type: "company",   x: 260, y: 410 },
];

export const GRAPH_EDGES: GraphEdge[] = [
  { from: "crude_oil",     to: "asian_paints",  label: "Input cost",     weight: 0.9, direction: "negative", kind: "causal" },
  { from: "crude_oil",     to: "adani_wilmar",  label: "Input cost",     weight: 0.7, direction: "negative", kind: "causal" },
  { from: "crude_oil",     to: "maruti",        label: "Fuel price",     weight: 0.5, direction: "negative", kind: "causal" },
  { from: "palm_oil",      to: "adani_wilmar",  label: "Primary input",  weight: 0.9, direction: "negative", kind: "causal" },
  { from: "palm_oil",      to: "britannia",     label: "COGS driver",    weight: 0.8, direction: "negative", kind: "causal" },
  { from: "rbi_rate",      to: "hdfc_bank",     label: "NIM driver",     weight: 1.0, direction: "positive", kind: "causal" },
  { from: "rbi_rate",      to: "axis_bank",     label: "NIM driver",     weight: 0.9, direction: "positive", kind: "causal" },
  { from: "rbi_rate",      to: "bajaj_finance", label: "CoF pressure",   weight: 0.8, direction: "negative", kind: "causal" },
  { from: "rbi_rate",      to: "maruti",        label: "EMI effect",     weight: 0.6, direction: "negative", kind: "causal" },
  { from: "china_dumping", to: "tata_steel",    label: "HRC pressure",   weight: 0.8, direction: "negative", kind: "causal" },
  { from: "usd_inr",       to: "infy",          label: "Revenue uplift", weight: 0.7, direction: "positive", kind: "causal" },
  { from: "asian_paints",  to: "berger_paints", label: "Correlated",     weight: 0.4, direction: "neutral",  kind: "factual" },
  { from: "tata_steel",    to: "maruti",        label: "Supplies to",    weight: 0.5, direction: "neutral",  kind: "factual" },
];

// ── Research Queries ───────────────────────────────────────────────────────────

export const RESEARCH_QUERIES: ResearchQuery[] = [
  {
    id: 1,
    query: "If Crude Oil hits $90/barrel, which Indian paint company loses the most margin?",
    primaryEntity: "Crude Oil @ $90/bbl",
    confidence: 0.87,
    summary: "Asian Paints bears the highest margin impact (~250bps EBITDA compression) due to 30% exposure to VAM (vinyl acetate monomer), a crude derivative. Berger Paints follows with ~190bps impact.",
    chain: [
      { degree: "Trigger", entity: "Crude Oil", impact: "Reaches $90/barrel via OPEC+ cut" },
      { degree: "1st Degree", entity: "VAM (Vinyl Acetate Monomer)", impact: "Spot price rises 18-20% with 6-week lag" },
      { degree: "2nd Degree", entity: "Asian Paints", impact: "Gross margin -250bps; management likely to cut FY25 EBITDA guidance" },
      { degree: "2nd Degree", entity: "Berger Paints", impact: "Gross margin -190bps; relatively better hedged" },
      { degree: "3rd Degree", entity: "Indigo Paints / Akzo Nobel", impact: "Smaller scale → less pricing power → -280bps potential impact" },
    ],
    affectedTickers: [
      { ticker: "ASIANPAINT", direction: "down", magnitude: "-8 to -12%" },
      { ticker: "BERGERPAINT", direction: "down", magnitude: "-6 to -9%" },
      { ticker: "INDIGOPNTS", direction: "down", magnitude: "-10 to -15%" },
      { ticker: "KANSAINER", direction: "down", magnitude: "-5 to -7%" },
      { ticker: "ONGC", direction: "up", magnitude: "+4 to +6%" },
    ],
    sources: [],
    relatedQueries: [],
    queryType: "domestic",
    globalMarkets: [],
  },
  {
    id: 2,
    query: "What happens to banking NIMs if RBI hikes rates by a cumulative 50bps?",
    primaryEntity: "RBI Repo Rate +50bps",
    confidence: 0.92,
    summary: "Large private banks (HDFC Bank, Axis) gain 30-40bps NIM expansion as floating rate book reprices. NBFCs like Bajaj Finance face 20-25bps NIM compression as funding costs rise faster.",
    chain: [
      { degree: "Trigger", entity: "RBI Repo Rate", impact: "Cumulative +50bps hike over 2 policy meetings" },
      { degree: "1st Degree", entity: "MCLR / Floating Rate Loans", impact: "MCLR reprices +40-45bps within 3 months" },
      { degree: "2nd Degree", entity: "HDFC Bank / Axis Bank", impact: "NIM expands 30-40bps; net interest income +₹800-1200 Cr annually" },
      { degree: "2nd Degree", entity: "Bajaj Finance / HDFC Ltd (legacy)", impact: "Cost of funds rises 40bps; NIM compresses -20-25bps" },
      { degree: "3rd Degree", entity: "Auto / Housing sector", impact: "EMI rises 4-6% → demand elasticity triggers 3-5% volume softness" },
    ],
    affectedTickers: [
      { ticker: "HDFCBANK", direction: "up", magnitude: "+8 to +12%" },
      { ticker: "AXISBANK", direction: "up", magnitude: "+6 to +10%" },
      { ticker: "BAJAJFIN", direction: "down", magnitude: "-6 to -10%" },
      { ticker: "MARUTI", direction: "down", magnitude: "-3 to -5%" },
      { ticker: "LICHSGFIN", direction: "down", magnitude: "-8 to -12%" },
    ],
    sources: [],
    relatedQueries: [],
    queryType: "domestic",
    globalMarkets: [],
  },
  {
    id: 3,
    query: "Impact of Indonesia palm oil export ban on Indian FMCG sector",
    primaryEntity: "Indonesia Palm Oil Ban",
    confidence: 0.84,
    summary: "A 60-day ban creates a supply shock lifting palm oil prices 15-20%. Adani Wilmar is most directly exposed. FMCG companies with biscuit/soap products face a 100-150bps EBITDA hit if unable to pass through.",
    chain: [
      { degree: "Trigger", entity: "Indonesia Trade Ministry", impact: "60-day ban on refined palm oil exports" },
      { degree: "1st Degree", entity: "Adani Wilmar / Ruchi Soya", impact: "Domestic edible oil prices spike 15-20%; inventory windfall short-term but input cost pain in 4-6 weeks" },
      { degree: "2nd Degree", entity: "Britannia / ITC / Dabur", impact: "Biscuit & soap COGS up 8-12%; either margin hit or volume risk from 3-4% price hike" },
      { degree: "3rd Degree", entity: "Polyplex / Huhtamaki India", impact: "If FMCG rationalizes SKUs → flexible packaging volumes drop 5-8%" },
    ],
    affectedTickers: [
      { ticker: "ADANIENT", direction: "up", magnitude: "+3 to +5% (short-term)" },
      { ticker: "BRITANNIA", direction: "down", magnitude: "-4 to -6%" },
      { ticker: "ITC", direction: "down", magnitude: "-2 to -4%" },
      { ticker: "DABUR", direction: "down", magnitude: "-3 to -5%" },
      { ticker: "POLYPLEX", direction: "down", magnitude: "-5 to -8%" },
    ],
    sources: [],
    relatedQueries: [],
    queryType: "domestic",
    globalMarkets: [],
  },
  {
    id: 4,
    query: "Which Indian companies benefit most from USD/INR depreciation to 85?",
    primaryEntity: "USD/INR @ 85",
    confidence: 0.89,
    summary: "IT majors benefit directly through higher INR revenues. Specialty chemical exporters (SRF, Navin Fluorine) gain. Import-dependent sectors (crude oil users, electronics assemblers) face margin headwinds.",
    chain: [
      { degree: "Trigger", entity: "USD/INR", impact: "Depreciates from 83.4 to 85 (1.9% move)" },
      { degree: "1st Degree", entity: "IT Exporters (TCS, Infosys, HCL)", impact: "Revenue hedge unwind → 1.5-2% INR revenue uplift; ~100bps EBIT margin expansion" },
      { degree: "2nd Degree", entity: "Pharma Exporters (Sun Pharma, Cipla)", impact: "US generics revenue translated back at higher rate → 80bps EBIT benefit" },
      { degree: "2nd Degree", entity: "Oil Importers (IOC, BPCL)", impact: "Crude import bill rises → under-recovery risk if fuel prices not hiked" },
      { degree: "3rd Degree", entity: "Aviation (IndiGo, Air India)", impact: "USD-denominated lease payments and fuel costs rise → EBITDA -200bps" },
    ],
    affectedTickers: [
      { ticker: "INFY", direction: "up", magnitude: "+4 to +6%" },
      { ticker: "TCS", direction: "up", magnitude: "+3 to +5%" },
      { ticker: "HCLTECH", direction: "up", magnitude: "+4 to +6%" },
      { ticker: "BPCL", direction: "down", magnitude: "-5 to -8%" },
      { ticker: "INDIGO", direction: "down", magnitude: "-6 to -9%" },
    ],
    sources: [],
    relatedQueries: [],
    queryType: "domestic",
    globalMarkets: [],
  },
  {
    id: 5,
    query: "Tata Steel second-degree impact if Chinese HRC dumping continues for 2 more quarters",
    primaryEntity: "Tata Steel under dumping pressure",
    confidence: 0.81,
    summary: "Sustained Chinese dumping forces Tata Steel to cut FY25 guidance for a 3rd time. Auto OEMs paradoxically benefit from lower steel input costs. However, downstream steel processors and tube makers face a volume slowdown.",
    chain: [
      { degree: "Trigger", entity: "China Mills", impact: "HRC exports at $420/tonne vs Indian $520 — $100 gap sustains for 6 months" },
      { degree: "1st Degree", entity: "Tata Steel / JSW Steel", impact: "India realization drops ₹2,500-3,500/tonne; FY25 EBITDA cut by ₹3,000-4,000 Cr" },
      { degree: "2nd Degree", entity: "Maruti / M&M / Tata Motors", impact: "Steel input costs fall 8-10% → ~100bps gross margin tailwind for auto OEMs" },
      { degree: "3rd Degree", entity: "APL Apollo / Surya Roshni (tube makers)", impact: "Weak pricing environment compresses margins despite volume growth; sell-through slows" },
    ],
    affectedTickers: [
      { ticker: "TATASTEEL", direction: "down", magnitude: "-12 to -18%" },
      { ticker: "JSWSTEEL", direction: "down", magnitude: "-10 to -15%" },
      { ticker: "MARUTI", direction: "up", magnitude: "+2 to +4%" },
      { ticker: "TATAMOTORS", direction: "up", magnitude: "+2 to +3%" },
      { ticker: "APLAPOLLO", direction: "down", magnitude: "-5 to -8%" },
    ],
    sources: [],
    relatedQueries: [],
    queryType: "domestic",
    globalMarkets: [],
  },
];

// ── Sector Impact Matrix ───────────────────────────────────────────────────────

export const SECTOR_IMPACT = [
  {
    factor: "RBI +25bps",
    banking: "+++",
    fmcg: "-",
    auto: "--",
    paint: "-",
    it: "~",
    metals: "-",
  },
  {
    factor: "Crude +$5",
    banking: "-",
    fmcg: "--",
    auto: "--",
    paint: "---",
    it: "~",
    metals: "-",
  },
  {
    factor: "Rupee -50p",
    banking: "-",
    fmcg: "-",
    auto: "--",
    paint: "--",
    it: "+++",
    metals: "+",
  },
  {
    factor: "Steel Dumping",
    banking: "~",
    fmcg: "~",
    auto: "++",
    paint: "~",
    it: "~",
    metals: "---",
  },
  {
    factor: "Palm Oil +15%",
    banking: "~",
    fmcg: "---",
    auto: "~",
    paint: "-",
    it: "~",
    metals: "~",
  },
  {
    factor: "FII Outflow",
    banking: "--",
    fmcg: "-",
    auto: "-",
    paint: "-",
    it: "--",
    metals: "--",
  },
];

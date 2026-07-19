# Sources

Where MarketMind's content comes from: live data feeds already wired into the
pipeline, candidate feeds researched for the macro monitor, and the academic
literature the design choices are grounded in.

---

## 1. Live data sources (wired into the codebase)

| Source | Feeds | Access | Wired in |
| --- | --- | --- | --- |
| Yahoo Finance RSS (`finance.yahoo.com/news/rssindex`) | Signal Feed / articles | Free, no key | `apps/jobs/src/scripts/seed-sources.ts` |
| Reuters Business RSS | Signal Feed / articles | Free, no key | `apps/jobs/src/scripts/seed-sources.ts` |
| CNBC Top News RSS | Signal Feed / articles | Free, no key | `apps/jobs/src/scripts/seed-sources.ts` |
| MarketWatch Top Stories RSS | Signal Feed / articles | Free, no key | `apps/jobs/src/scripts/seed-sources.ts` |
| Finnhub News API | Signal Feed / articles | Paid tier, rate-limited | `apps/jobs/src/scripts/seed-sources.ts` |
| Wikidata SPARQL (`query.wikidata.org/sparql`) | Knowledge graph entities (companies, commodities, CEOs) | Free, no key | `packages/db/src/seed-kg.ts` |
| Google Search grounding (via Gemini) | Research workspace evidence + citations | Paid (Gemini API) | `apps/api/src/graph/research.ts` |
| Zerodha Kite Connect | Portfolio holdings | OAuth, paid developer app | `apps/web/app/api/broker/zerodha/` |

---

## 2. Candidate sources for the macro monitor (researched, not yet all wired)

The macro indicators (`packages/db/src/seed-macro.ts`) are currently seeded
with fixed placeholder values. These are the real sources identified to
replace them.

| Indicator | Recommended source | Access |
| --- | --- | --- |
| USD/INR | RBI Reference Rate Archive; Yahoo Finance `INR=X` | Free, HTML/unofficial JSON |
| Brent Crude | EIA Open Data API | Free, key required |
| Nifty 50 / Nifty Bank / India VIX | NSE `api/allIndices`; Yahoo Finance `^NSEI` `^NSEBANK` `^INDIAVIX` | Free, unofficial |
| Gold (INR/10g) | GoldAPI.io | Free tier, key required (spot, not IBJA landed price) |
| FII / DII net flows | NSE `api/fiidiiTradeReact`; NSDL FPI portal | Free, unofficial/scrape |
| RBI Repo Rate / CRR | RBI Weekly Statistical Supplement | Free, scrape |
| 10Y G-Sec yield | FBIL (7-day lag); FRED `INDIRLTLT01STM` (monthly) | Free |
| System liquidity (LAF) | RBI daily Money Market Operations press releases | Free, scrape only |
| Palm oil (Bursa Malaysia) | No free feed found — Barchart/Refinitiv paid only | Paid |
| HRC steel (India) | SteelMint/BigMint — paid only | Paid |

---

## 3. Research literature

### Financial knowledge graphs
- [FinDKG: Financial Dynamic Knowledge Graph](https://xiaohui-victor-li.github.io/FinDKG/)
- [FinKario: Event-Enhanced Automated Construction of Financial Knowledge Graph](https://arxiv.org/pdf/2508.00961)
- [FinReflectKG: Agentic Construction and Evaluation of Financial Knowledge Graphs](https://arxiv.org/pdf/2508.17906)

### Causal graphs and event propagation
- [CausalStock: Deep End-to-end Causal Discovery for News-driven Stock Movement Prediction (NeurIPS 2024)](https://arxiv.org/html/2411.06391v1)
- [Causal knowledge graph construction for enterprise innovation events](https://link.springer.com/article/10.1007/s44443-025-00086-3)
- [Leveraging enterprise knowledge graph to infer web events' influences via self-supervised learning](https://www.sciencedirect.com/science/article/abs/pii/S1570826822000142)
- [WikiCausal: Corpus and Evaluation Framework for Causal Knowledge Graph Construction](https://arxiv.org/pdf/2409.00331)

### Retrieval-augmented generation / grounding
- [Retrieval-Augmented Generation for Large Language Models: A Survey](https://arxiv.org/abs/2312.10997)
- [A Survey of Retrieval-Augmented Generation (RAG) for Large Language Models (IEEE)](https://ieeexplore.ieee.org/document/11300411/)

### Structured / schema-constrained LLM output
- [JSONSchemaBench: A Rigorous Benchmark of Structured Outputs for Language Models](https://arxiv.org/pdf/2501.10868)
- [SLOT: Structuring the Output of Large Language Models](https://arxiv.org/pdf/2505.04016)

### Entity linking / knowledge base grounding
- [Entity Linking with Wikidata: A Systematic Literature Review (ACM Computing Surveys)](https://dl.acm.org/doi/10.1145/3795134)
- [OpenTapioca: Lightweight Entity Linking for Wikidata](https://arxiv.org/pdf/1904.09131)

### Deduplication and clustering of news
- [Duplicate News Story Detection Revisited](https://link.springer.com/chapter/10.1007/978-3-642-45068-6_18)
- [RevDet: Robust and Memory Efficient Event Detection and Tracking in Large News Feeds](https://arxiv.org/pdf/2103.04390)

### Explainable AI in finance
- [A comprehensive review on financial explainable AI (Artificial Intelligence Review, 2024)](https://link.springer.com/article/10.1007/s10462-024-11077-7)

### Financial sentiment / NLP
- Tetlock, P.C. (2007). *Giving Content to Investor Sentiment: The Role of Media in the Stock Market.* The Journal of Finance, 62(3). — foundational study linking media sentiment to stock market pressure.
- [Sentiment correlation in financial news networks and associated market movements](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7862280/)

---

## Notes on use

- Section 1 lists sources currently exercised by the running pipeline — cite these when describing "what the prototype does."
- Section 2 lists sources identified for the macro monitor but not yet all wired — cite these only as "designed/future work," not as live behavior.
- Section 3 supports the *design choices* (knowledge graph modeling, causal edges, RAG grounding, schema validation, deduplication, sentiment) — not claims that MarketMind reproduces any specific paper's results.

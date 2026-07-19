# MarketMind India — Presentation Content

*AI-Driven Financial Intelligence with Knowledge Graphs and Causal Analysis*

16:9 · Core deck: 18 slides · Backup: 7 slides

> MarketMind India is an explainable financial-intelligence workspace that connects market events to first-, second-, and third-degree effects on Indian companies and investor portfolios.

**Status tags used on technical slides:** `IMPLEMENTED` — present in the codebase and demoable · `PROTOTYPE` — implemented but uses curated/mock data or provider-dependent behavior · `FUTURE` — planned, not built.

---

# Core deck

## Slide 1 — Title

**MarketMind India**
*AI-Driven Financial Intelligence with Knowledge Graphs and Causal Analysis*

Final Year Project · B.Tech in Computer Science & Business Systems
Department of Computer Science & Business Systems
Academic Year 2025–26

Highlighted path motif: `Crude Oil → Input Costs → Company Margins → Portfolio Risk`

## Slide 2 — The motivating question `PROTOTYPE`

**If crude oil reaches $90 per barrel, what happens next?**

1. Which Indian companies are directly exposed?
2. Which sectors face second-order pressure?
3. Which of my holdings may have a weakening investment thesis?

**A headline gives the event. An investor needs the transmission path.**

```mermaid
flowchart LR
    A["Crude oil rises"] --> B["Resin and transport costs rise"]
    B --> C["Paint and logistics margins compress"]
    C --> D["Pricing or demand changes"]
    D --> E["Portfolio thesis risk"]
```

## Slide 3 — Problem definition

**Financial data is abundant. Financial context is fragmented.**

- News, macro releases, company disclosures, and portfolio data live in separate tools.
- Duplicate and generic stories create information overload.
- Second- and third-order economic effects require manual research.
- Most alerts react to price or headlines, not to changes in an investor's thesis.
- Generic AI summaries may sound convincing without exposing a structured mechanism or evidence.

**Problem statement**
There is no accessible, unified, and explainable workflow that connects a market event to its causal impact on Indian companies and the user's actual holdings.

## Slide 4 — Existing solutions and the gap

| Platform type | Strength | Remaining gap |
| --- | --- | --- |
| Screener.in | Fundamentals and screening | Limited multi-hop event reasoning |
| TickerTape | Retail-friendly analytics | Limited causal-path explanation |
| TradingView | Charts and technical analysis | Not thesis- or relationship-centric |
| Bloomberg Terminal | Breadth and institutional depth | Expensive and inaccessible to most retail users |
| Generic AI chat | Fast summaries | Structure, grounding, and portfolio linkage vary |

**MarketMind's focus:** explainable contextual propagation for Indian equities.

## Slide 5 — Objectives and proposed solution `IMPLEMENTED / PROTOTYPE`

**Objective: turn scattered market signals into explainable, portfolio-aware context.**

1. Ingest and deduplicate financial events.
2. Represent the Indian market as typed entities and weighted relationships.
3. Trace direct, second-degree, and third-degree impact paths.
4. Ground AI research in recent evidence and validate its output structure.
5. Connect market context to portfolio concentration and thesis risk.

**Output:** what changed → how it propagates → who is affected → why it matters

## Slide 6 — End-to-end user and data workflow `IMPLEMENTED / PROTOTYPE`

```mermaid
flowchart LR
    A["News / macro event"] --> B["Canonicalize and deduplicate"]
    B --> C["Classify signal relevance"]
    C --> D["Link entities and relationships"]
    D --> E["Trace causal path"]
    E --> F["Grounded research output"]
    F --> G["Portfolio and thesis-risk review"]
```

Evidence bar: `source → timestamp → relationship → confidence`

**User receives:**

- A concise event summary
- A first- to third-degree causal chain
- Affected NSE/BSE tickers and direction
- Confidence and supporting sources
- Relevant portfolio risk flags

## Slide 7 — High-level architecture `IMPLEMENTED`

```mermaid
flowchart TB
    subgraph Sources["Data sources"]
        RSS["RSS feeds"]
        WD["Wikidata SPARQL"]
        CUR["Curated market relations"]
        GS["Google Search grounding"]
        ZD["Zerodha / broker imports"]
    end

    subgraph Processing["Processing and intelligence"]
        TR["Trigger.dev ingestion"]
        NORM["Canonicalization + SHA-256 deduplication"]
        KG["Knowledge graph + macro rules"]
        AI["Two-stage Gemini research"]
        RISK["Portfolio risk logic"]
    end

    subgraph Platform["Platform"]
        DB["PostgreSQL / Neon + Prisma"]
        API["Next.js APIs + Hono research service"]
        UI["Next.js web application"]
    end

    RSS --> TR --> NORM --> DB
    WD --> KG
    CUR --> KG
    KG --> DB
    GS --> AI
    DB --> AI
    ZD --> RISK
    DB --> RISK
    AI --> API
    RISK --> API
    DB --> API --> UI
```

- Bun + Turborepo monorepo
- Next.js 16 + React 19 + TypeScript
- PostgreSQL + Prisma 7
- Trigger.dev + `rss-parser`
- Gemini structured output + Zod validation
- `vis-network` for graph exploration

## Slide 8 — Scheduled ingestion and signal filtering `IMPLEMENTED / PROTOTYPE`

**Every 15 minutes**

`Source registry → RSS poll → raw event → canonical article → signal feed`

- Configurable source registry and per-source cursor
- URL cleanup and SHA-256 deduplication key
- Separate source publication and system ingestion timestamps
- Three retry attempts with exponential randomized backoff
- Append-only raw events for audit and reprocessing
- Transparent, configurable relevance threshold

**Prototype note:** signal category and density logic is rule- and source-tier-based; richer NLP scoring is future work.

## Slide 9 — Financial knowledge graph `IMPLEMENTED`

**The Indian market is modeled as a directed graph,** `G(V, E)`

**Nodes:** Companies · Sectors · Commodities · Macro factors · People

**Edges carry:**

- Factual or causal type
- Positive, negative, or neutral direction
- Weight from 0 to 1
- Source and human-readable evidence

Examples:

- `Company → has CEO → Person`
- `Crude Oil → input-cost pressure → Asian Paints`
- `RBI Repo Rate → NIM driver → HDFC Bank`

## Slide 10 — Causal propagation and grounded AI research `PROTOTYPE`

**Example propagation**

| Degree | Entity | Mechanism |
| --- | --- | --- |
| Trigger | Crude Oil | Global supply shock raises price |
| 1st Degree | Paint manufacturers | Resin and solvent costs rise |
| 2nd Degree | Dealers and consumers | Price increases may reduce demand |
| 3rd Degree | Portfolio thesis | Margin assumptions may weaken |

**Two-stage research workflow**

1. Gemini + Google Search gathers recent facts and source links.
2. A second Gemini call produces schema-constrained causal output.
3. Zod validates confidence, chain steps, tickers, directions, and follow-up questions.

**Important:** the output is an evidence-backed scenario, not a guaranteed forecast.

## Slide 11 — Macro regime and sector impact `IMPLEMENTED / PROTOTYPE`

**Macro Monitor combines:**

- Indicators and time-stamped observations
- Sector-impact matrix
- RBI rate timeline
- Active regime alerts
- Multi-hop propagation chains

**Example regime:** rising crude + hawkish rate conditions → higher vigilance for rate-sensitive and import-dependent holdings.

## Slide 12 — Portfolio and thesis-risk analysis `PROTOTYPE`

**From market event to personal exposure**

- Zerodha Kite Connect holdings integration
- CSV/manual import for Groww and INDmoney positions
- Current value, invested value, profit and loss, and return
- Sector and single-stock concentration checks
- Thesis state: `INTACT`, `AT RISK`, `BROKEN`, or `UNMAPPED`

**The key question is not only "Did the price fall?"**
**It is "Did the reason for owning the stock change?"**

## Slide 13 — Product walkthrough and live demo `LIVE DEMO`

**Demo question**
"If crude oil rises sharply, which Indian paint, logistics, aviation, and chemical companies face the clearest margin pressure, and why?"

**Demo route**

1. Signal Feed — show ingest/discard logic and filters.
2. Knowledge Graph — select Crude Oil and inspect connected entities.
3. Research — run the prepared causal query and show sources, chain, confidence, and affected tickers.
4. Portfolio — show how the event maps to concentration and thesis flags.

## Slide 14 — Key engineering decisions `IMPLEMENTED`

| Decision | Reason |
| --- | --- |
| PostgreSQL adjacency graph | Simpler prototype deployment and one consistent data layer |
| Typed Prisma schema | Compile-time safety and repeatable database access |
| Idempotent upserts | Safe setup and re-seeding without duplicate nodes or edges |
| Raw + canonical article layers | Auditability, deduplication, and future reprocessing |
| Two-stage AI workflow | Separate live grounding from strict structured output |
| Explicit fallbacks | Demonstrable degradation without hiding unavailable live data |

## Slide 15 — Evaluation and current results `PROTOTYPE EVALUATION`

**What the prototype demonstrates**

- End-to-end flow from scheduled source ingestion to user-facing analysis
- Deduplication and preservation of source versus ingestion timestamps
- Typed graph nodes and weighted factual/causal relations
- Interactive filtering and evidence inspection in the graph
- Schema-validated causal research with source links and confidence
- Portfolio concentration and thesis-state checks

**Evaluation dimensions**

1. Data integrity
2. Entity and relation accuracy
3. Causal-path plausibility
4. Grounding and source quality
5. Interface usability
6. Safe communication of uncertainty

**No unsupported accuracy percentage is claimed.** Formal historical backtesting is future work.

## Slide 16 — Limitations, safety, and ethics `CURRENT LIMITATIONS`

- Coverage depends on configured RSS feeds, curated seeds, and provider credentials.
- Most relationship weights are expert estimates, not learned causal coefficients.
- LLM grounding and validation reduce — but do not eliminate — incorrect reasoning or weak sources.
- The system is India-first and is not a tick-level institutional terminal.
- Broker integration is a prototype and needs production-grade authentication, consent, encryption, and audit controls.
- MarketMind supports human decisions; it does not provide guaranteed predictions or regulated investment advice.

**Safety principle:** evidence + uncertainty + human review

## Slide 17 — Future scope `FUTURE`

**Near term**

- Add primary sources: NSE/BSE filings, RBI releases, and authoritative macro series
- Improve entity linking, story clustering, and semantic-density scoring
- Let users define persistent thesis assumptions and contradiction rules

**Longer term**

- Calibrate graph weights using historical event outcomes and market regimes
- Add authenticated multi-user operation, secure broker-token storage, observability, and audit logs
- Evaluate forecasting only after clean labels, backtesting, leakage controls, and calibration

## Slide 18 — Conclusion

**MarketMind turns isolated signals into traceable market context.**

`Event → Evidence → Causal Path → Affected Companies → Portfolio Review`

- Explainable by design
- India-first and portfolio-aware
- Modular, typed, and extensible
- Built for decision support with human oversight

**Thank you. Questions?**

---

# Backup slides (viva only)

## Backup 1 — Database model

**Trigger schema:** `Source` · `SourceCursor` · `RawEvent` · `Article` · `ArticleCluster`

**Default schema:** `Entity` · `EntityRelation` · `MacroIndicator` · `MacroObservation` · `MacroImpactRule` · `MacroPropagationChain` · `MacroSignal`

**Key integrity controls**

- Unique article deduplication key
- Unique graph relation tuple: source node, target node, label, and kind
- Indexed entity, edge, source, and timestamp fields
- Cascade cleanup for graph relations

## Backup 2 — Why PostgreSQL instead of Neo4j?

**Why PostgreSQL was sufficient for the prototype**

- Existing persistent data layer for articles and macro observations
- Straightforward typed integration through Prisma
- Simple deployment on Neon
- Current graph size and traversal depth are limited
- Edge direction, weight, evidence, and provenance fit a relational adjacency model

**When a graph database becomes useful**

- Much larger graph and deeper arbitrary traversals
- Graph-specific algorithms at high query volume
- Complex path ranking or community detection

## Backup 3 — How the AI output is controlled

1. The query is validated at the API boundary.
2. Search grounding gathers recent factual context.
3. Structured generation is constrained by a response schema.
4. Zod validates the parsed JSON.
5. Source links from the grounding step replace unverified generated links.
6. Confidence and evidence remain visible to the user.

**Residual risk:** structured output can still contain a plausible but incorrect economic inference; human review remains necessary.

## Backup 4 — Deduplication and timestamp integrity

```mermaid
flowchart LR
    A["RSS item"] --> B["GUID / URL / title"]
    B --> C["SHA-256 deduplication key"]
    C --> D{"Already seen?"}
    D -- Yes --> E["Skip"]
    D -- No --> F["Store raw event"]
    F --> G["Canonicalize URL"]
    G --> H["Upsert article"]
    H --> I["Preserve publishedAt; record ingestedAt"]
```

## Backup 5 — Example graph relation

**Relation:** Crude Oil → Asian Paints

- **Kind:** Causal
- **Direction:** Negative
- **Weight:** Curated strength estimate
- **Mechanism:** Crude-derived inputs such as resins and solvents increase production costs
- **Evidence:** Human-readable explanation stored with the edge
- **Interpretation:** A research hypothesis for scenario analysis, not proof of future price movement

## Backup 6 — Security and production readiness

**Prototype controls**

- Environment-based provider credentials
- Server-side Zerodha exchange flow
- HTTP-only session cookie
- Validated API contracts
- Provider rate limiting and retries

**Required before production**

- User authentication and authorization
- Encrypted durable broker-token storage
- Consent and revocation workflows
- Audit logs and security monitoring
- Regulatory and investment-advice review
- Formal privacy and retention policy

## Backup 7 — Planned evaluation framework

| Area | Proposed metric |
| --- | --- |
| Ingestion | Duplicate rate, timestamp correctness, source success rate |
| Entity linking | Precision, recall, and alias-resolution accuracy |
| Graph | Edge precision, evidence coverage, path plausibility |
| Research | Source relevance, schema pass rate, human factuality score |
| Portfolio | Correct holding normalization and deterministic risk checks |
| Usability | Task completion rate, time to insight, reviewer feedback |
| Future forecasting | Backtested error, calibration, stability, and leakage checks |

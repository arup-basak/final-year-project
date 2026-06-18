# Knowledge Graph — Resources & How They Are Used

This document describes the **data sources** and **libraries** that power the
financial knowledge graph, and traces exactly **where and how** each one is used
in the code.

The knowledge graph models the Indian financial market as a set of **nodes**
(companies, commodities, macro indicators, sectors, people) connected by
**edges** that are either *factual* (structural facts, e.g. "has CEO") or
*causal* (cause→effect links, e.g. "Crude Oil → Asian Paints input cost").

---

## 1. At a glance

| Resource | Type | Role in the graph | Cost / Key |
| --- | --- | --- | --- |
| **Wikidata SPARQL** | External API | Live factual edges (e.g. company → CEO) and canonical entity labels | Free, no key |
| **Curated seed data** | In-code dataset | Entities (companies, commodities, macros, sectors) and causal edges with evidence | — |
| **PostgreSQL (Neon)** | Database | Persistent store for nodes (`entities`) and edges (`entity_relations`) | `DATABASE_URL` |
| **Prisma 7** | ORM | Schema definition, upserts, typed queries | — |
| **`vis-network` 10** | Frontend lib | Force-directed graph rendering in the browser | — |
| **`@tanstack/react-query` 5** | Frontend lib | Fetches `/api/graph`, caches, falls back to mock data | — |
| **`mock-data.ts`** | In-code dataset | Static fallback graph shown when the DB is empty | — |

> The graph today is **seeded** from Wikidata + curated data. The `entity_relations`
> table is designed so the news pipeline can later layer additional `causal`
> edges on top — see [§7 Future direction](#7-future-direction).

---

## 2. Data flow overview

```
                    ┌────────────────────────┐
  Wikidata SPARQL ─▶│  seed-kg.ts            │
  (CEOs, labels)    │  (one-off seed script) │
                    │                        │
  Curated dataset ─▶│  upsertEntity()        │
  (companies,       │  upsertRelation()      │
   commodities,     └───────────┬────────────┘
   macros, sectors,             │ writes
   causal edges)                ▼
                    ┌────────────────────────┐
                    │  PostgreSQL (Neon)     │
                    │  entities              │
                    │  entity_relations      │
                    └───────────┬────────────┘
                                │ Prisma query
                                ▼
                    ┌────────────────────────┐
                    │  GET /api/graph        │  app/api/graph/route.ts
                    │  → { nodes, edges }    │
                    └───────────┬────────────┘
                                │ fetch
                                ▼
                    ┌────────────────────────┐
                    │  useGraphData()        │  hooks/use-graph-data.ts
                    │  react-query + fallback│
                    └───────────┬────────────┘
                                │ props
                                ▼
                    ┌────────────────────────┐
                    │ EntityRelationshipGraph│  components/entity-relationship-graph.tsx
                    │ vis-network rendering  │
                    └────────────────────────┘
```

---

## 3. Wikidata SPARQL — live factual data

**Endpoint:** `https://query.wikidata.org/sparql`
**Used in:** `packages/db/src/seed-kg.ts`
**Cost:** free, public, no API key (a descriptive `User-Agent` is required by
Wikidata etiquette).

### How it is called

A small helper wraps the SPARQL HTTP API. It builds a URL with the query and
`format=json`, sets the required headers, and applies a 30s timeout:

```ts
// packages/db/src/seed-kg.ts
const WIKIDATA_SPARQL = "https://query.wikidata.org/sparql";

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
```

### What we fetch from it

Each curated company carries a **Wikidata QID** (e.g. Reliance, TCS). We query
Wikidata for the company's CEO via property **`P169` (chief executive officer)**
and turn each result into a `person` node plus a `has CEO` factual edge:

```ts
// packages/db/src/seed-kg.ts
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
  // ...validate QIDs and label...
  const personRow = await upsertEntity(ceoQid, ceoLabel, "person");
  const fromId = companyMap.get(compQid);
  if (!fromId) continue;
  await upsertRelation(fromId, personRow.id, "has CEO", "factual", "neutral", 1.0, "wikidata");
}
```

**Why Wikidata?** It is the canonical, free, structured source for company
metadata. The CEO link is genuinely live data — re-running the seed picks up
CEO changes. The call is wrapped in `try/catch` so a Wikidata outage degrades
gracefully (`"Wikidata CEO fetch skipped (not critical)"`) instead of breaking
the seed.

---

## 4. Curated seed dataset — entities & causal edges

**Used in:** `packages/db/src/seed-kg.ts`

The structural backbone of the graph is hand-curated in the seed script because
it requires **domain knowledge** that no single API exposes cleanly:

- **Commodities** (8) — Crude Oil, Gold, Silver, Steel, Coal, Copper, Natural Gas, Palm Oil
- **Macros** (7) — RBI Repo Rate, India CPI, USD/INR, GDP Growth, CAD, Fiscal Deficit, RBI
- **Sectors** (~10) — Banking, IT Services, Energy, Auto, FMCG, Metals, Pharma, etc.
- **Companies** (~30) — top NSE/BSE names, each with a Wikidata QID, ticker, aliases, sector
- **Causal edges** — macro→macro (e.g. *crude → CPI*) and macro/commodity→company
  (e.g. *repo rate → bank NIM*), each with an `evidence` string explaining the
  economic mechanism.

These are written through two upsert helpers so the seed is **idempotent** (safe
to re-run):

```ts
// packages/db/src/seed-kg.ts
async function upsertEntity(externalId, label, type, aliases = [], source = "wikidata") {
  return prisma.entity.upsert({
    where: { externalId },
    create: { label, type, externalId, aliases, source },
    update: { label, aliases },
    select: { id: true, externalId: true },
  });
}

async function upsertRelation(fromId, toId, label, kind, direction, weight, source, evidence?) {
  return prisma.entityRelation.upsert({
    where: { fromId_toId_label_kind: { fromId, toId, label, kind } },
    create: { fromId, toId, label, kind, direction, weight, source, evidence },
    update: { direction, weight, evidence },
  });
}
```

### Edge attributes (what each edge carries)

| Field | Meaning | Example |
| --- | --- | --- |
| `label` | Human-readable link name | `"Input cost"`, `"NIM driver"` |
| `kind` | `factual` (structural) or `causal` (cause→effect) | `causal` |
| `direction` | `positive` / `negative` / `neutral` | `negative` |
| `weight` | Strength of influence, `0.000–1.000` | `0.9` |
| `evidence` | Why the link exists (causal edges) | "Crude is a key input to paint resins" |
| `source` | Provenance | `wikidata` or `curated` |

> **On `weight`:** today the weights are curated estimates. They are stored as
> `Decimal(4,3)` precisely so they can later be replaced with empirically derived
> values (e.g. rolling price correlations / regression betas) without a schema change.

### Run the seed

```bash
bun run --filter @repo/db seed-kg   # or, from packages/db:  bun src/seed-kg.ts
```

---

## 5. PostgreSQL + Prisma — storage layer

**Schema:** `packages/db/prisma/schema.prisma`
**DB:** Neon Postgres (`DATABASE_URL`), accessed via Prisma 7 with the
`@prisma/adapter-pg` driver adapter.

The graph lives in two tables in the `default` schema (the `trigger` schema holds
the separate news-ingestion pipeline):

```prisma
model Entity {
  id         String     @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  label      String
  type       EntityType            // commodity | macro | company | person | sector
  externalId String?    @unique @map("external_id")   // Wikidata QID
  aliases    String[]   @default([])
  source     String     @default("wikidata")
  outgoing   EntityRelation[] @relation("from")
  incoming   EntityRelation[] @relation("to")
  @@index([type])
  @@map("entities")
}

model EntityRelation {
  id        String            @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  fromId    String            @map("from_id") @db.Uuid
  toId      String            @map("to_id")   @db.Uuid
  label     String
  kind      RelationKind      @default(factual)   // factual | causal
  direction RelationDirection @default(neutral)   // positive | negative | neutral
  weight    Decimal           @default(1.0) @db.Decimal(4, 3)
  source    String            @default("wikidata")
  evidence  String?
  @@unique([fromId, toId, label, kind])   // prevents duplicate edges → idempotent seed
  @@index([fromId]); @@index([toId]); @@index([kind])
  @@map("entity_relations")
}
```

Key design choices:

- **`@@unique([fromId, toId, label, kind])`** is what makes `upsertRelation`
  idempotent — re-seeding updates the existing edge instead of duplicating it.
- **`externalId` is unique** and holds the Wikidata QID, so Wikidata-sourced and
  curated data reconcile to the same node.
- **Cascade deletes** on the foreign keys keep the graph consistent if a node is removed.

---

## 6. Serving & rendering the graph

### 6.1 API route — `GET /api/graph`

**File:** `apps/web/app/api/graph/route.ts`

Loads every entity with its outgoing relations via Prisma and flattens them into
a `{ nodes, edges }` payload. `weight` (a Prisma `Decimal`) is coerced to a JS
number for the client. The response is cached for 60s (`export const revalidate = 60`).

```ts
const entities = await prisma.entity.findMany({
  include: { outgoing: true },
  orderBy: { createdAt: "asc" },
});

const nodes = entities.map((e) => ({ id: e.id, label: e.label, type: e.type }));
const edges = entities.flatMap((e) =>
  e.outgoing.map((r) => ({
    from: r.fromId, to: r.toId, label: r.label,
    weight: Number(r.weight), direction: r.direction, kind: r.kind,
  })));

return NextResponse.json({ nodes, edges });
```

### 6.2 Data hook — `useGraphData()`

**File:** `apps/web/hooks/use-graph-data.ts`
**Library:** `@tanstack/react-query`

Fetches `/api/graph`, caches it for 5 minutes, and **falls back to the static
`mock-data.ts` graph when the database is empty** — flagged via `isLive`. This is
why a fresh checkout still renders a graph before the seed has run.

```ts
const data = await res.json() as { nodes: GraphNode[]; edges: GraphEdge[] };
if (!data.nodes.length) {
  return { nodes: GRAPH_NODES, edges: GRAPH_EDGES, isLive: false };  // fallback
}
return { ...data, isLive: true };
```

### 6.3 Static fallback — `mock-data.ts`

**File:** `apps/web/lib/mock-data.ts`

Holds the canonical `GraphNode` / `GraphEdge` TypeScript types plus a hand-built
demo graph (`GRAPH_NODES`, `GRAPH_EDGES`) — e.g. *Crude Oil → Asian Paints
(input cost, negative, 0.9)*. It is purely a **design-time / empty-DB fallback**;
once the DB is seeded, `isLive: true` and this data is not used.

### 6.4 Rendering — `vis-network`

**File:** `apps/web/components/entity-relationship-graph.tsx`
**Library:** `vis-network` (v10), imported lazily as `vis-network/standalone`.

The component converts nodes/edges into `vis-network` `DataSet`s and runs a
**Barnes–Hut force-directed physics** layout. Visual encoding:

- **Node colour = entity type** (`NODE_COLORS`: commodity/macro/company/person/sector).
- **Edge colour = direction** (`EDGE_COLORS`: positive=green, negative=red, neutral=grey).
- **Edge width = weight** (`width: 1 + e.weight * 2`) and the edge label shows the
  weight to one decimal.

```ts
const { Network, DataSet } = await import("vis-network/standalone");
// ...
const network = new Network(container, { nodes: vn, edges: ve }, {
  physics: {
    enabled: true,
    stabilization: { iterations: 200, updateInterval: 25 },
    barnesHut: { gravitationalConstant: -9000, centralGravity: 0.25,
                 springLength: 140, springConstant: 0.035, damping: 0.12 },
  },
  nodes: { shape: "dot" },
  edges: { smooth: { enabled: true, type: "curvedCW", roundness: 0.12 } },
  interaction: { hover: true, tooltipDelay: 150, zoomView: true, dragView: true },
  layout: { improvedLayout: true },
});
```

Supporting UI: `components/graph-controls.tsx` (filter by node type / edge kind)
and `components/graph-node-panel.tsx` (incoming/outgoing edges for a selected node).

---

## 7. Future direction

The schema deliberately separates **factual** and **causal** edges via the `kind`
enum, and the `entity_relations` comment in the schema notes:

> `kind=causal: news-derived cause→effect, layered on by the pipeline`

So the intended evolution is:

1. **Empirical weights** — replace curated `weight` values with rolling price
   correlations / regression betas computed from market data (e.g. Yahoo Finance
   for commodity & equity series, RBI DBIE for macro series). The `Decimal(4,3)`
   column already accommodates this.
2. **News-derived causal edges** — the Trigger.dev jobs in `apps/jobs` ingest
   news (`rss-parser`) into the `trigger` schema; an extraction step can mine
   entity co-occurrence / cause-effect language and write new `causal` edges with
   `source = "news"` and an `evidence` snippet.

Neither requires a schema migration — only new writers feeding `upsertRelation`.

---

## 8. File reference

| Concern | File |
| --- | --- |
| Seed script (Wikidata + curated) | `packages/db/src/seed-kg.ts` |
| Graph schema (entities/relations) | `packages/db/prisma/schema.prisma` |
| API endpoint | `apps/web/app/api/graph/route.ts` |
| Data-fetching hook | `apps/web/hooks/use-graph-data.ts` |
| Static fallback + types | `apps/web/lib/mock-data.ts` |
| Graph rendering (vis-network) | `apps/web/components/entity-relationship-graph.tsx` |
| Controls / side panel | `apps/web/components/graph-controls.tsx`, `graph-node-panel.tsx` |

"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowDownToLine,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleDollarSign,
  Link2,
  Pencil,
  RefreshCcw,
  ShieldCheck,
  TrendingUp,
  Upload,
  XCircle,
} from "lucide-react";
import type { ThesisNote, ThesisStatus } from "@/lib/types";
import { TickerBadge } from "@/components/ticker-badge";
import { ThesisEditor } from "@/components/thesis-editor";

async function fetchThesisNotes(): Promise<ThesisNote[]> {
  const res = await fetch("/api/portfolio/thesis");
  if (!res.ok) return [];
  return res.json() as Promise<ThesisNote[]>;
}

type BrokerName = "Zerodha" | "Groww" | "INDmoney";

type Holding = {
  broker: BrokerName;
  ticker: string;
  name?: string;
  exchange?: string;
  isin?: string;
  sector: string;
  quantity: number;
  settledQuantity?: number;
  averagePrice: number;
  lastPrice: number;
  closePrice?: number;
  pnl: number;
  dayChange?: number;
  dayChangePct?: number;
  product?: string;
};

type ZerodhaHoldingsResponse = {
  broker: "Zerodha";
  profile?: { userName?: string; userId?: string } | null;
  syncedAt: string;
  holdings: Holding[];
};

const STATUS_CONFIG: Record<
  ThesisStatus,
  { label: string; cls: string; icon: typeof AlertTriangle }
> = {
  intact: {
    label: "INTACT",
    cls: "border-success/30 bg-success/10 text-success",
    icon: TrendingUp,
  },
  "at-risk": {
    label: "AT RISK",
    cls: "border-warning/30 bg-warning/10 text-warning",
    icon: AlertTriangle,
  },
  broken: {
    label: "BROKEN",
    cls: "border-destructive/30 bg-destructive/10 text-destructive",
    icon: XCircle,
  },
};

const CONNECTORS: {
  broker: BrokerName;
  label: string;
  mode: "api" | "import";
  note: string;
}[] = [
  {
    broker: "Zerodha",
    label: "Kite Connect",
    mode: "api",
    note: "Official API sync for holdings after Kite login.",
  },
  {
    broker: "Groww",
    label: "CSV Import",
    mode: "import",
    note: "Use exported holdings until a supported retail API exists.",
  },
  {
    broker: "INDmoney",
    label: "CSV Import",
    mode: "import",
    note: "Import portfolio rows from reports or manual export.",
  },
];

function currency(value: number) {
  return value.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
}

function pct(value: number) {
  return `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function normaliseTicker(value: string) {
  return value.trim().toUpperCase().replace(".NS", "");
}

function matchThesis(holding: Holding, notesByTicker: Map<string, ThesisNote>) {
  return notesByTicker.get(holding.ticker);
}

function deriveSector(ticker: string, notesByTicker: Map<string, ThesisNote>) {
  return notesByTicker.get(ticker)?.sector ?? "Unclassified";
}

function parseImportedHoldings(
  text: string,
  broker: BrokerName,
  notesByTicker: Map<string, ThesisNote>,
): Holding[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map<Holding | null>((line, index) => {
      const cells = line.split(/,|\t/).map((cell) => cell.trim());
      const looksLikeHeader = index === 0 && /ticker|symbol|quantity|qty/i.test(line);
      if (looksLikeHeader) return null;

      const ticker = normaliseTicker(cells[0] ?? "");
      const quantity = Number(cells[1] ?? 0);
      const averagePrice = Number(cells[2] ?? 0);
      const lastPrice = Number(cells[3] ?? cells[2] ?? 0);
      if (!ticker || !Number.isFinite(quantity) || quantity <= 0) return null;

      const sector = cells[4] || deriveSector(ticker, notesByTicker);
      return {
        broker,
        ticker,
        sector,
        quantity,
        averagePrice,
        lastPrice,
        pnl: (lastPrice - averagePrice) * quantity,
      };
    })
    .filter((holding): holding is Holding => holding !== null);
}

function ConnectorCard({
  broker,
  connected,
  disabled,
  onConnect,
}: {
  broker: (typeof CONNECTORS)[number];
  connected: boolean;
  disabled: boolean;
  onConnect: () => void;
}) {
  const Icon = broker.mode === "api" ? Link2 : Upload;

  return (
    <div className="rounded-lg border border-border bg-card/40 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4 text-success" />
            <h3 className="text-sm font-semibold text-foreground">{broker.broker}</h3>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{broker.label}</p>
        </div>
        <span
          className={`rounded border px-2 py-0.5 text-[10px] font-mono ${
            connected
              ? "border-success/30 bg-success/10 text-success"
              : "border-border bg-muted/30 text-muted-foreground"
          }`}
        >
          {connected ? "CONNECTED" : broker.mode === "api" ? "READY" : "IMPORT"}
        </span>
      </div>
      <p className="mt-4 min-h-10 text-xs leading-relaxed text-muted-foreground">{broker.note}</p>
      <button
        onClick={onConnect}
        disabled={disabled}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {broker.mode === "api" ? <Link2 className="h-4 w-4" /> : <ArrowDownToLine className="h-4 w-4" />}
        {broker.mode === "api" ? "Connect" : "Use Import"}
      </button>
    </div>
  );
}

function AnalysisPanel({
  holdings,
  notesByTicker,
}: {
  holdings: Holding[];
  notesByTicker: Map<string, ThesisNote>;
}) {
  const invested = holdings.reduce((sum, holding) => sum + holding.averagePrice * holding.quantity, 0);
  const current = holdings.reduce((sum, holding) => sum + holding.lastPrice * holding.quantity, 0);
  const pnl = current - invested;
  const pnlPct = invested ? (pnl / invested) * 100 : 0;
  const sectors = holdings.reduce<Record<string, number>>((acc, holding) => {
    acc[holding.sector] = (acc[holding.sector] ?? 0) + holding.lastPrice * holding.quantity;
    return acc;
  }, {});
  const topSector = Object.entries(sectors).sort((a, b) => b[1] - a[1])[0];
  const topHolding = [...holdings].sort(
    (a, b) => b.lastPrice * b.quantity - a.lastPrice * a.quantity,
  )[0];
  const thesisCounts = holdings.reduce(
    (acc, holding) => {
      const thesis = matchThesis(holding, notesByTicker);
      if (!thesis?.status) acc.unmapped += 1;
      else acc[thesis.status] += 1;
      return acc;
    },
    { intact: 0, "at-risk": 0, broken: 0, unmapped: 0 },
  );
  const warnings = [
    topSector && topSector[1] / current > 0.4
      ? `${topSector[0]} concentration is ${(topSector[1] / current * 100).toFixed(0)}%`
      : null,
    topHolding && topHolding.lastPrice * topHolding.quantity > current * 0.25
      ? `${topHolding.ticker} is above 25% of portfolio value`
      : null,
    thesisCounts.broken > 0 ? `${thesisCounts.broken} holding has a broken thesis` : null,
    thesisCounts.unmapped > 0 ? `${thesisCounts.unmapped} holding needs a thesis mapped` : null,
  ].filter(Boolean);

  return (
    <div className="rounded-lg border border-border bg-card/40 p-5">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Portfolio Analysis</h2>
          <p className="text-xs text-muted-foreground">Allocation, thesis risk, and concentration checks</p>
        </div>
        <BarChart3 className="h-5 w-5 text-success" />
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        {[
          { label: "Current Value", value: currency(current), cls: "text-foreground" },
          { label: "Invested", value: currency(invested), cls: "text-foreground" },
          { label: "Total P&L", value: currency(pnl), cls: pnl >= 0 ? "text-success" : "text-destructive" },
          { label: "Return", value: pct(pnlPct), cls: pnlPct >= 0 ? "text-success" : "text-destructive" },
        ].map((metric) => (
          <div key={metric.label} className="rounded-lg border border-border bg-muted/20 p-3">
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{metric.label}</div>
            <div className={`mt-1 font-mono text-lg font-semibold ${metric.cls}`}>{metric.value}</div>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_0.9fr]">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Sector Exposure
            </h3>
            <span className="text-xs text-muted-foreground">{Object.keys(sectors).length} sectors</span>
          </div>
          <div className="space-y-3">
            {Object.entries(sectors)
              .sort((a, b) => b[1] - a[1])
              .map(([sector, value]) => (
                <div key={sector}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-foreground">{sector}</span>
                    <span className="font-mono text-muted-foreground">{((value / current) * 100).toFixed(1)}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted/40">
                    <div className="h-full bg-success" style={{ width: `${(value / current) * 100}%` }} />
                  </div>
                </div>
              ))}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-muted/20 p-4">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Risk Flags
          </h3>
          {warnings.length ? (
            <div className="space-y-2">
              {warnings.map((warning) => (
                <div key={warning} className="flex items-start gap-2 text-sm text-warning">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{warning}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-start gap-2 text-sm text-success">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>No concentration or thesis health flags from current holdings.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function HoldingRow({
  holding,
  expanded,
  onToggle,
  notesByTicker,
  onThesisSaved,
}: {
  holding: Holding;
  expanded: boolean;
  onToggle: () => void;
  notesByTicker: Map<string, ThesisNote>;
  onThesisSaved: () => void;
}) {
  const [editingThesis, setEditingThesis] = useState(false);
  const thesis = matchThesis(holding, notesByTicker);
  const currentValue = holding.lastPrice * holding.quantity;
  const invested = holding.averagePrice * holding.quantity;
  const returnPct = invested ? (holding.pnl / invested) * 100 : 0;

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card/40">
      <button
        onClick={onToggle}
        className="grid w-full grid-cols-[minmax(96px,0.8fr)_minmax(140px,1.4fr)_minmax(110px,0.7fr)_minmax(120px,0.8fr)_minmax(86px,0.6fr)_32px] items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-muted/10"
      >
        <div>
          <TickerBadge symbol={holding.ticker} className="font-mono font-bold text-foreground hover:text-success">
            {holding.ticker}
          </TickerBadge>
          <div className="text-xs text-muted-foreground">{holding.broker}</div>
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-foreground">{holding.name ?? holding.ticker}</div>
          <div className="truncate text-xs text-muted-foreground">{holding.sector}</div>
        </div>
        <div className="font-mono text-sm text-foreground">
          {holding.quantity.toLocaleString("en-IN")}
          <div className="text-xs text-muted-foreground">{holding.product ?? holding.exchange ?? "EQ"}</div>
        </div>
        <div>
          <div className="font-mono text-sm text-foreground">{currency(currentValue)}</div>
          <div className="text-xs text-muted-foreground">
            Avg {currency(holding.averagePrice)} · LTP {currency(holding.lastPrice)}
          </div>
        </div>
        <div className={`font-mono text-sm font-semibold ${holding.pnl >= 0 ? "text-success" : "text-destructive"}`}>
          {pct(returnPct)}
          <div className="text-xs">{currency(holding.pnl)}</div>
        </div>
        <div className="text-muted-foreground">
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </div>
      </button>

      {expanded && (
        <div className="grid gap-5 border-t border-border px-4 py-4 md:grid-cols-[1fr_0.8fr]">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Thesis Link
              </h4>
              {thesis && !editingThesis && (
                <button
                  onClick={() => setEditingThesis(true)}
                  className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Pencil className="h-3 w-3" /> Edit
                </button>
              )}
            </div>
            {editingThesis ? (
              <ThesisEditor
                ticker={holding.ticker}
                holding={thesis}
                onDone={() => {
                  setEditingThesis(false);
                  onThesisSaved();
                }}
              />
            ) : thesis ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  {thesis.status && (
                    <span className={`rounded border px-2 py-0.5 text-xs font-mono ${STATUS_CONFIG[thesis.status].cls}`}>
                      {STATUS_CONFIG[thesis.status].label}
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground">Started {thesis.thesisDate}</span>
                </div>
                <p className="text-sm leading-relaxed text-foreground">{thesis.thesis}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">{thesis.statusReason}</p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-warning">
                  No thesis mapped. Add one before relying on automated health checks.
                </p>
                <button
                  onClick={() => setEditingThesis(true)}
                  className="rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted-foreground hover:text-foreground hover:border-success/40 transition-colors"
                >
                  + Add thesis
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Invested", value: currency(invested) },
              { label: "Current", value: currency(currentValue) },
              { label: "Day Move", value: holding.dayChangePct === undefined ? "n/a" : pct(holding.dayChangePct) },
              { label: "ISIN", value: holding.isin ?? "n/a" },
            ].map((metric) => (
              <div key={metric.label} className="rounded-lg border border-border bg-muted/20 p-3">
                <div className="text-xs text-muted-foreground">{metric.label}</div>
                <div className="mt-1 break-words font-mono text-sm font-semibold text-foreground">{metric.value}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PortfolioPage() {
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [expandedTicker, setExpandedTicker] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<ThesisStatus | "All" | "unmapped">("All");
  const [selectedImportBroker, setSelectedImportBroker] = useState<BrokerName>("Groww");
  const [importText, setImportText] = useState("");
  const [syncState, setSyncState] = useState<"idle" | "syncing" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  const { data: thesisNotes = [], refetch: refetchThesisNotes } = useQuery({
    queryKey: ["portfolio-thesis-notes"],
    queryFn: fetchThesisNotes,
  });
  const notesByTicker = useMemo(
    () => new Map(thesisNotes.map((n) => [n.ticker, n])),
    [thesisNotes],
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const broker = params.get("broker");
    const brokerError = params.get("broker_error");
    if (broker === "zerodha") {
      setMessage("Zerodha connected. Sync holdings to refresh live positions.");
      window.history.replaceState(null, "", "/portfolio");
    }
    if (brokerError) {
      setMessage(`Broker connection failed: ${brokerError}`);
      window.history.replaceState(null, "", "/portfolio");
    }
  }, []);

  const connectedBrokers = useMemo(
    () => new Set<BrokerName>(holdings.map((holding) => holding.broker)),
    [holdings],
  );

  const filtered = holdings.filter((holding) => {
    if (filterStatus === "All") return true;
    const thesis = matchThesis(holding, notesByTicker);
    if (filterStatus === "unmapped") return !thesis;
    return thesis?.status === filterStatus;
  });

  async function connectZerodha() {
    setSyncState("syncing");
    setMessage(null);
    const response = await fetch("/api/broker/zerodha/login");
    const payload = (await response.json()) as { loginUrl?: string; error?: string };
    setSyncState("idle");
    if (!response.ok || !payload.loginUrl) {
      setMessage(payload.error ?? "Unable to start Zerodha login");
      return;
    }
    window.location.href = payload.loginUrl;
  }

  async function syncZerodhaHoldings() {
    setSyncState("syncing");
    setMessage(null);
    const response = await fetch("/api/broker/zerodha/holdings");
    const payload = (await response.json()) as ZerodhaHoldingsResponse | { error?: string };
    if (!response.ok || !("holdings" in payload)) {
      setSyncState("error");
      setMessage((payload as { error?: string }).error ?? "Unable to sync Zerodha holdings");
      return;
    }
    setHoldings((current) => [
      ...current.filter((holding) => holding.broker !== "Zerodha"),
      ...payload.holdings.map((holding) => ({
        ...holding,
        sector: holding.sector || deriveSector(holding.ticker, notesByTicker),
      })),
    ]);
    setSyncState("idle");
    setMessage(`Synced ${payload.holdings.length} Zerodha holdings.`);
  }

  function importHoldings() {
    const parsed = parseImportedHoldings(importText, selectedImportBroker, notesByTicker);
    if (!parsed.length) {
      setMessage("Paste rows as ticker, quantity, average price, last price, sector.");
      return;
    }
    setHoldings((current) => [
      ...current.filter((holding) => holding.broker !== selectedImportBroker),
      ...parsed,
    ]);
    setImportText("");
    setMessage(`Imported ${parsed.length} ${selectedImportBroker} holdings.`);
  }

  const thesisStatusCounts = holdings.reduce(
    (acc, holding) => {
      const thesis = matchThesis(holding, notesByTicker);
      if (!thesis?.status) acc.unmapped += 1;
      else acc[thesis.status] += 1;
      return acc;
    },
    { intact: 0, "at-risk": 0, broken: 0, unmapped: 0 },
  );

  return (
    <div className="h-full overflow-y-auto">
      <div className="sticky top-0 z-10 border-b border-border bg-background/85 px-8 py-4 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold text-foreground">Portfolio</h1>
            <p className="text-xs text-muted-foreground">Broker holdings · Thesis health · Risk analysis</p>
          </div>
          <button
            onClick={syncZerodhaHoldings}
            disabled={syncState === "syncing"}
            className="inline-flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-sm font-medium text-success transition-colors hover:bg-success/15 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCcw className={`h-4 w-4 ${syncState === "syncing" ? "animate-spin" : ""}`} />
            Sync Zerodha
          </button>
        </div>
      </div>

      <div className="space-y-6 px-8 py-6">
        {message && (
          <div
            className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
              syncState === "error"
                ? "border-destructive/30 bg-destructive/10 text-destructive"
                : "border-success/30 bg-success/10 text-success"
            }`}
          >
            {syncState === "error" ? <AlertTriangle className="mt-0.5 h-4 w-4" /> : <CheckCircle2 className="mt-0.5 h-4 w-4" />}
            <span>{message}</span>
          </div>
        )}

        <div className="grid gap-4 xl:grid-cols-3">
          {CONNECTORS.map((connector) => (
            <ConnectorCard
              key={connector.broker}
              broker={connector}
              connected={connectedBrokers.has(connector.broker)}
              disabled={syncState === "syncing"}
              onConnect={() => {
                if (connector.broker === "Zerodha") void connectZerodha();
                else setSelectedImportBroker(connector.broker);
              }}
            />
          ))}
        </div>

        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          <AnalysisPanel holdings={holdings} notesByTicker={notesByTicker} />

          <div className="rounded-lg border border-border bg-card/40 p-5">
            <div className="mb-4 flex items-center gap-2">
              <CircleDollarSign className="h-4 w-4 text-success" />
              <h2 className="text-sm font-semibold text-foreground">Import Holdings</h2>
            </div>
            <div className="mb-3 flex gap-2">
              {(["Groww", "INDmoney"] as const).map((broker) => (
                <button
                  key={broker}
                  onClick={() => setSelectedImportBroker(broker)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    selectedImportBroker === broker
                      ? "border-success/30 bg-success/10 text-success"
                      : "border-border bg-muted/20 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {broker}
                </button>
              ))}
            </div>
            <textarea
              value={importText}
              onChange={(event) => setImportText(event.target.value)}
              placeholder="TICKER, QTY, AVG_PRICE, LTP, SECTOR"
              className="h-32 w-full resize-none rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-success/40"
            />
            <button
              onClick={importHoldings}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/50"
            >
              <Upload className="h-4 w-4" />
              Import {selectedImportBroker}
            </button>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Expected order: ticker, quantity, average price, last traded price, optional sector.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["All", "intact", "at-risk", "broken", "unmapped"] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setFilterStatus(filter)}
              className={`rounded-lg border px-4 py-1.5 text-sm font-medium capitalize transition-colors ${
                filterStatus === filter
                  ? "border-success/30 bg-success/10 text-success"
                  : "border-border bg-muted/30 text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              }`}
            >
              {filter === "All"
                ? `All (${holdings.length})`
                : filter === "unmapped"
                  ? `Unmapped (${thesisStatusCounts.unmapped})`
                  : `${STATUS_CONFIG[filter].label} (${thesisStatusCounts[filter]})`}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-[minmax(96px,0.8fr)_minmax(140px,1.4fr)_minmax(110px,0.7fr)_minmax(120px,0.8fr)_minmax(86px,0.6fr)_32px] gap-4 px-4 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            <span>Ticker</span>
            <span>Name</span>
            <span>Qty</span>
            <span>Value</span>
            <span>P&L</span>
            <span />
          </div>
          {filtered.map((holding) => (
            <HoldingRow
              key={`${holding.broker}-${holding.ticker}`}
              holding={holding}
              expanded={expandedTicker === `${holding.broker}-${holding.ticker}`}
              onToggle={() => {
                const key = `${holding.broker}-${holding.ticker}`;
                setExpandedTicker(expandedTicker === key ? null : key);
              }}
              notesByTicker={notesByTicker}
              onThesisSaved={() => void refetchThesisNotes()}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

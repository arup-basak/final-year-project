import { prisma } from "@repo/db";

// ---------------------------------------------------------------------------
// Real-data macro ingestion.
//
// Every indicator here is fetched live — never fabricated. On a fetch
// failure the indicator is simply skipped for this run (the previous
// MacroObservation stays as the latest reading); we never write a made-up
// number.
//
// Deliberately NOT covered: `liquidity` (RBI LAF surplus/deficit),
// `palm_oil` (Bursa Malaysia), `hrc_steel` (SteelMint/BigMint). No free
// programmatic source exists for these as of this writing — see research
// notes. Their MacroIndicator catalog rows still exist (seeded once via
// seed-macro.ts) so the UI doesn't break, they just won't get fresh
// observations until a paid feed is wired up.
// ---------------------------------------------------------------------------

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

function numOrNull(v: unknown): number | null {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
}

// ── Yahoo Finance (unofficial, no key) ────────────────────────────────────────

async function fetchYahooPrice(symbol: string): Promise<number | null> {
  try {
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}`,
      {
        headers: { "User-Agent": BROWSER_UA, Accept: "application/json" },
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      chart?: { result?: [{ meta?: { regularMarketPrice?: number } }] };
    };
    return numOrNull(json.chart?.result?.[0]?.meta?.regularMarketPrice);
  } catch (err) {
    console.error(`[ingest-macro] Yahoo fetch failed for ${symbol}:`, err);
    return null;
  }
}

// ── NSE India (unofficial, needs a warmed cookie session) ─────────────────────

async function nseFetch(path: string): Promise<unknown | null> {
  try {
    const headers: Record<string, string> = {
      "User-Agent": BROWSER_UA,
      Accept: "*/*",
      "Accept-Language": "en-US,en;q=0.9",
      Referer: "https://www.nseindia.com/",
    };
    const home = await fetch("https://www.nseindia.com/", {
      headers,
      signal: AbortSignal.timeout(10_000),
    });
    const rawCookies =
      typeof home.headers.getSetCookie === "function"
        ? home.headers.getSetCookie()
        : (home.headers.get("set-cookie")?.split(", ") ?? []);
    const cookieHeader = rawCookies.map((c) => c.split(";")[0]).join("; ");

    const res = await fetch(`https://www.nseindia.com${path}`, {
      headers: { ...headers, Cookie: cookieHeader },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.error(`[ingest-macro] NSE fetch failed for ${path}:`, err);
    return null;
  }
}

type NseIndicesRow = { index: string; last: number };

async function fetchEquityIndices(): Promise<{
  nifty50: number | null;
  niftyBank: number | null;
  indiaVix: number | null;
}> {
  const data = (await nseFetch("/api/allIndices")) as { data?: NseIndicesRow[] } | null;
  const rows = data?.data ?? [];
  const find = (name: string) => numOrNull(rows.find((r) => r.index === name)?.last);

  let nifty50 = find("NIFTY 50");
  let niftyBank = find("NIFTY BANK");
  let indiaVix = find("INDIA VIX");

  if (nifty50 === null) nifty50 = await fetchYahooPrice("^NSEI");
  if (niftyBank === null) niftyBank = await fetchYahooPrice("^NSEBANK");
  if (indiaVix === null) indiaVix = await fetchYahooPrice("^INDIAVIX");

  return { nifty50, niftyBank, indiaVix };
}

type NseFiiDiiRow = { category: string; netValue: number | string };

async function fetchFiiDii(): Promise<{ fii: number | null; dii: number | null }> {
  const data = (await nseFetch("/api/fiidiiTradeReact")) as NseFiiDiiRow[] | null;
  if (!Array.isArray(data)) return { fii: null, dii: null };

  const fiiRow = data.find((d) => /FII|FPI/i.test(d.category));
  const diiRow = data.find((d) => /DII/i.test(d.category));
  return { fii: numOrNull(fiiRow?.netValue), dii: numOrNull(diiRow?.netValue) };
}

// ── RBI Weekly Statistical Supplement (best-effort HTML scrape) ───────────────
// Repo rate & CRR change only ~6x/year, so occasional scrape failures are
// low-risk — the previous DB value simply carries forward.

function extractRateNear(html: string, label: RegExp): number | null {
  const idx = html.search(label);
  if (idx === -1) return null;
  const window = html.slice(idx, idx + 500);
  const match = window.match(/(\d+\.\d{1,2})/);
  return match ? Number(match[1]) : null;
}

async function fetchRbiRates(): Promise<{ repoRate: number | null; crr: number | null }> {
  try {
    const res = await fetch("https://www.rbi.org.in/Scripts/BS_ViewWss.aspx", {
      headers: { "User-Agent": BROWSER_UA },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return { repoRate: null, crr: null };
    const html = await res.text();
    return {
      repoRate: extractRateNear(html, /Policy Repo Rate/i),
      crr: extractRateNear(html, /Cash Reserve Ratio/i),
    };
  } catch (err) {
    console.error("[ingest-macro] RBI WSS fetch failed:", err);
    return { repoRate: null, crr: null };
  }
}

// ── EIA (Brent crude, official + free with a key) ─────────────────────────────

async function fetchEiaBrent(): Promise<number | null> {
  const apiKey = process.env.EIA_API_KEY;
  if (!apiKey) return null;
  try {
    const url = `https://api.eia.gov/v2/petroleum/pri/spt/data/?api_key=${apiKey}&frequency=daily&data[0]=value&facets[series][]=RBRTE&sort[0][column]=period&sort[0][direction]=desc&length=1`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return null;
    const json = (await res.json()) as { response?: { data?: [{ value?: number | string }] } };
    return numOrNull(json.response?.data?.[0]?.value);
  } catch (err) {
    console.error("[ingest-macro] EIA Brent fetch failed:", err);
    return null;
  }
}

async function fetchBrent(): Promise<number | null> {
  const eia = await fetchEiaBrent();
  if (eia !== null) return eia;
  return fetchYahooPrice("BZ=F");
}

// ── Gold: GoldAPI.io (INR-native) with a Yahoo+USD/INR fallback ───────────────

async function fetchGoldApiInrPer10g(): Promise<number | null> {
  const apiKey = process.env.GOLDAPI_KEY;
  if (!apiKey) return null;
  try {
    const res = await fetch("https://www.goldapi.io/api/XAU/INR", {
      headers: { "x-access-token": apiKey, Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { price_gram_24k?: number };
    // price_gram_24k is spot XAU converted to INR/gram — not the true IBJA
    // landed price (which bakes in import duty/GST/local premium), but the
    // best free automatable approximation available.
    return numOrNull(json.price_gram_24k) !== null ? Number(json.price_gram_24k) * 10 : null;
  } catch (err) {
    console.error("[ingest-macro] GoldAPI fetch failed:", err);
    return null;
  }
}

async function fetchGold(usdInr: number | null): Promise<number | null> {
  const viaGoldApi = await fetchGoldApiInrPer10g();
  if (viaGoldApi !== null) return viaGoldApi;
  if (usdInr === null) return null;
  const usdPerOz = await fetchYahooPrice("GC=F");
  if (usdPerOz === null) return null;
  return (usdPerOz / 31.1034768) * 10 * usdInr;
}

// ── Observation recording ──────────────────────────────────────────────────────

type DeltaFormatter = (diff: number) => string;

const BPS_DELTA: DeltaFormatter = (diff) => `${diff > 0 ? "+" : ""}${Math.round(diff * 100)}bps`;
const ABS2_DELTA: DeltaFormatter = (diff) => `${diff > 0 ? "+" : ""}${diff.toFixed(2)}`;
const ABS1_DELTA: DeltaFormatter = (diff) => `${diff > 0 ? "+" : ""}${diff.toFixed(1)}`;
const PCT_DELTA: DeltaFormatter = (diff) => `${diff > 0 ? "+" : ""}${diff.toFixed(2)}%`;
const POINTS_DELTA: DeltaFormatter = (diff) =>
  `${diff > 0 ? "+" : ""}${Math.round(diff).toLocaleString("en-IN")}`;

async function recordObservation(
  indicatorId: string,
  numericValue: number,
  displayValue: string,
  formatDelta: DeltaFormatter,
): Promise<void> {
  const previous = await prisma.macroObservation.findFirst({
    where: { indicatorId },
    orderBy: { observedAt: "desc" },
    select: { numericValue: true },
  });

  let delta = "First reading";
  let deltaSign = 0;
  if (previous?.numericValue !== null && previous?.numericValue !== undefined) {
    const diff = numericValue - Number(previous.numericValue);
    if (Math.abs(diff) < 1e-9) {
      delta = "Unchanged";
    } else {
      deltaSign = diff > 0 ? 1 : -1;
      delta = formatDelta(diff);
    }
  }

  await prisma.macroObservation.create({
    data: { indicatorId, numericValue, displayValue, delta, deltaSign },
  });
}

async function recordFlow(indicatorId: string, netValueCr: number): Promise<void> {
  // FII/DII net flows are already a daily delta (not a price level), so the
  // "delta" field describes the flow itself rather than a diff-of-a-diff.
  const displayValue = `₹${netValueCr >= 0 ? "+" : ""}${Math.round(netValueCr).toLocaleString("en-IN")} Cr`;
  await prisma.macroObservation.create({
    data: {
      indicatorId,
      numericValue: netValueCr,
      displayValue,
      delta: netValueCr >= 0 ? "Net buying" : "Net selling",
      deltaSign: netValueCr >= 0 ? 1 : -1,
    },
  });
}

// ── Orchestration ──────────────────────────────────────────────────────────────

export async function ingestMacro(): Promise<{ updated: string[]; skipped: string[] }> {
  const [usdInr, indices, fiiDii, rbi] = await Promise.all([
    fetchYahooPrice("INR=X"),
    fetchEquityIndices(),
    fetchFiiDii(),
    fetchRbiRates(),
  ]);
  const [brent, gold] = await Promise.all([fetchBrent(), fetchGold(usdInr)]);

  const updated: string[] = [];
  const skipped: string[] = [];

  const priceIndicators: {
    id: string;
    value: number | null;
    displayValue: (v: number) => string;
    formatDelta: DeltaFormatter;
  }[] = [
    { id: "repo_rate", value: rbi.repoRate, displayValue: (v) => `${v.toFixed(2)}%`, formatDelta: BPS_DELTA },
    { id: "crr", value: rbi.crr, displayValue: (v) => `${v.toFixed(2)}%`, formatDelta: BPS_DELTA },
    { id: "usd_inr", value: usdInr, displayValue: (v) => v.toFixed(2), formatDelta: ABS2_DELTA },
    { id: "crude", value: brent, displayValue: (v) => `$${v.toFixed(1)} / bbl`, formatDelta: ABS1_DELTA },
    { id: "gold", value: gold, displayValue: (v) => `₹${Math.round(v).toLocaleString("en-IN")} / 10g`, formatDelta: POINTS_DELTA },
    { id: "nifty50", value: indices.nifty50, displayValue: (v) => v.toLocaleString("en-IN", { maximumFractionDigits: 0 }), formatDelta: POINTS_DELTA },
    { id: "nifty_bank", value: indices.niftyBank, displayValue: (v) => v.toLocaleString("en-IN", { maximumFractionDigits: 0 }), formatDelta: POINTS_DELTA },
    { id: "india_vix", value: indices.indiaVix, displayValue: (v) => v.toFixed(1), formatDelta: PCT_DELTA },
  ];

  for (const ind of priceIndicators) {
    if (ind.value === null) {
      skipped.push(ind.id);
      continue;
    }
    await recordObservation(ind.id, ind.value, ind.displayValue(ind.value), ind.formatDelta);
    updated.push(ind.id);
  }

  for (const [id, value] of [
    ["fii_flows", fiiDii.fii],
    ["dii_flows", fiiDii.dii],
  ] as const) {
    if (value === null) {
      skipped.push(id);
      continue;
    }
    await recordFlow(id, value);
    updated.push(id);
  }

  // Deliberately unhandled: liquidity, palm_oil, hrc_steel — no free
  // programmatic source available (see module comment above).
  skipped.push("liquidity", "palm_oil", "hrc_steel");

  return { updated, skipped };
}

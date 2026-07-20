export type KiteHolding = {
  tradingsymbol: string;
  exchange: string;
  isin?: string;
  quantity: number;
  t1_quantity: number;
  average_price: number;
  last_price: number;
  close_price: number;
  pnl: number;
  day_change: number;
  day_change_percentage: number;
  product: string;
};

type KiteHoldingsResponse = {
  status: "success" | "error";
  data?: KiteHolding[];
  message?: string;
};

export type ZerodhaHoldingsResult =
  | { ok: true; holdings: KiteHolding[] }
  | { ok: false; status: number; error: string };

// Shared by /api/broker/zerodha/holdings and /api/portfolio — both need the
// same live Kite Connect call, just shaped differently for their consumers.
export async function fetchZerodhaHoldings(
  accessToken: string | undefined,
): Promise<ZerodhaHoldingsResult> {
  const apiKey = process.env.ZERODHA_API_KEY;
  if (!apiKey) {
    return { ok: false, status: 500, error: "ZERODHA_API_KEY is not configured" };
  }
  if (!accessToken) {
    return { ok: false, status: 401, error: "Zerodha is not connected" };
  }

  const response = await fetch("https://api.kite.trade/portfolio/holdings", {
    headers: {
      "X-Kite-Version": "3",
      Authorization: `token ${apiKey}:${accessToken}`,
    },
    cache: "no-store",
  });

  const payload = (await response.json()) as KiteHoldingsResponse;
  if (!response.ok || payload.status !== "success" || !payload.data) {
    return {
      ok: false,
      status: response.status || 502,
      error: payload.message ?? "Unable to fetch Zerodha holdings",
    };
  }

  return { ok: true, holdings: payload.data };
}

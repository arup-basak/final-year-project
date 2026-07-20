export type GrowwHolding = {
  isin: string;
  trading_symbol: string;
  quantity: number;
  average_price: number;
  pledge_quantity: number;
  demat_locked_quantity: number;
  groww_locked_quantity: number;
};

type GrowwHoldingsResponse = {
  status: "SUCCESS" | "FAILURE";
  payload?: { holdings: GrowwHolding[] };
  error?: { message: string };
};

export type GrowwHoldingsResult =
  | { ok: true; holdings: GrowwHolding[] }
  | { ok: false; status: number; error: string };

// Mirrors fetchZerodhaHoldings in ./zerodha.ts — same shape so both brokers'
// routes can normalize into a common portfolio holding type.
export async function fetchGrowwHoldings(
  accessToken: string | undefined,
): Promise<GrowwHoldingsResult> {
  if (!accessToken) {
    return { ok: false, status: 401, error: "Groww is not connected" };
  }

  const response = await fetch("https://api.groww.in/v1/holdings/user", {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      "X-API-VERSION": "1.0",
    },
    cache: "no-store",
  });

  const payload = (await response.json()) as GrowwHoldingsResponse;
  if (!response.ok || payload.status !== "SUCCESS" || !payload.payload) {
    return {
      ok: false,
      status: response.status || 502,
      error: payload.error?.message ?? "Unable to fetch Groww holdings",
    };
  }

  return { ok: true, holdings: payload.payload.holdings };
}

// Groww access tokens are minted from a long-lived API key + secret via
// a signed checksum, not a daily login redirect like Kite Connect.
export async function generateGrowwAccessToken(): Promise<
  { ok: true; accessToken: string } | { ok: false; status: number; error: string }
> {
  const apiKey = process.env.GROWW_API_KEY;
  const apiSecret = process.env.GROWW_API_SECRET;
  if (!apiKey || !apiSecret) {
    return { ok: false, status: 500, error: "GROWW_API_KEY / GROWW_API_SECRET is not configured" };
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const checksum = await sha256Hex(`${apiKey}${apiSecret}${timestamp}`);

  const response = await fetch("https://api.groww.in/v1/token/api/access", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key_type: "approval", checksum, timestamp }),
  });

  const payload = (await response.json()) as {
    status: "SUCCESS" | "FAILURE";
    token?: string;
    error?: { message: string };
  };

  if (!response.ok || payload.status !== "SUCCESS" || !payload.token) {
    return {
      ok: false,
      status: response.status || 502,
      error: payload.error?.message ?? "Unable to generate Groww access token",
    };
  }

  return { ok: true, accessToken: payload.token };
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

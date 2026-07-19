import { NextRequest, NextResponse } from "next/server";

type KiteHolding = {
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

export async function GET(request: NextRequest) {
  const apiKey = process.env.ZERODHA_API_KEY;
  const accessToken = request.cookies.get("zerodha_access_token")?.value;
  const profile = request.cookies.get("zerodha_profile")?.value;

  if (!apiKey) {
    return NextResponse.json(
      { error: "ZERODHA_API_KEY is not configured" },
      { status: 500 },
    );
  }

  if (!accessToken) {
    return NextResponse.json(
      { error: "Zerodha is not connected" },
      { status: 401 },
    );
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
    return NextResponse.json(
      { error: payload.message ?? "Unable to fetch Zerodha holdings" },
      { status: response.status || 502 },
    );
  }

  return NextResponse.json({
    broker: "Zerodha",
    profile: profile ? JSON.parse(profile) : null,
    syncedAt: new Date().toISOString(),
    holdings: payload.data.map((holding) => ({
      broker: "Zerodha",
      ticker: holding.tradingsymbol,
      exchange: holding.exchange,
      isin: holding.isin,
      quantity: holding.quantity + holding.t1_quantity,
      settledQuantity: holding.quantity,
      averagePrice: holding.average_price,
      lastPrice: holding.last_price,
      closePrice: holding.close_price,
      pnl: holding.pnl,
      dayChange: holding.day_change,
      dayChangePct: holding.day_change_percentage,
      product: holding.product,
    })),
  });
}

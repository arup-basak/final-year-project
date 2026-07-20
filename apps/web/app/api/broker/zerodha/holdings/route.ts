import { NextRequest, NextResponse } from "next/server";
import { fetchZerodhaHoldings } from "@/lib/zerodha";

export async function GET(request: NextRequest) {
  const accessToken = request.cookies.get("zerodha_access_token")?.value;
  const profile = request.cookies.get("zerodha_profile")?.value;

  const result = await fetchZerodhaHoldings(accessToken);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    broker: "Zerodha",
    profile: profile ? JSON.parse(profile) : null,
    syncedAt: new Date().toISOString(),
    holdings: result.holdings.map((holding) => ({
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

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@repo/db";
import { fetchZerodhaHoldings } from "@/lib/zerodha";
import { dbStatusToFrontend } from "@/lib/thesis";
import type { PortfolioHolding } from "@/lib/types";

export const dynamic = "force-dynamic";

// Live Zerodha holdings merged with manually-entered ThesisNote rows, keyed
// by ticker. Holdings are never persisted — always fetched fresh from Kite.
export async function GET(request: NextRequest) {
  const accessToken = request.cookies.get("zerodha_access_token")?.value;
  const [holdingsResult, notes] = await Promise.all([
    fetchZerodhaHoldings(accessToken),
    prisma.thesisNote.findMany(),
  ]);

  if (!holdingsResult.ok) {
    return NextResponse.json({ connected: false, holdings: [] as PortfolioHolding[] });
  }

  const notesByTicker = new Map(notes.map((n) => [n.ticker, n]));

  const holdings: PortfolioHolding[] = holdingsResult.holdings.map((h) => {
    const note = notesByTicker.get(h.tradingsymbol);
    const base: PortfolioHolding = {
      ticker: h.tradingsymbol,
      exchange: h.exchange,
      sector: note?.sector ?? undefined,
      quantity: h.quantity + h.t1_quantity,
      averagePrice: h.average_price,
      lastPrice: h.last_price,
      pnl: h.pnl,
      dayChangePct: h.day_change_percentage,
    };
    if (!note) return base;
    return {
      ...base,
      thesis: note.thesis,
      thesisBullets: note.thesisBullets,
      targetPrice: Number(note.targetPrice),
      status: dbStatusToFrontend(note.status),
      statusReason: note.statusReason,
      thesisDate: note.thesisDate.toISOString().slice(0, 10),
    };
  });

  return NextResponse.json({ connected: true, holdings });
}

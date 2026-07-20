import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@repo/db";
import { ThesisNoteInput, dbStatusToFrontend, frontendStatusToDb } from "@/lib/thesis";

export async function GET() {
  const notes = await prisma.thesisNote.findMany({ orderBy: { thesisDate: "desc" } });
  return NextResponse.json(
    notes.map((n) => ({
      ticker: n.ticker,
      sector: n.sector ?? undefined,
      thesis: n.thesis,
      thesisBullets: n.thesisBullets,
      targetPrice: Number(n.targetPrice),
      status: dbStatusToFrontend(n.status),
      statusReason: n.statusReason,
      thesisDate: n.thesisDate.toISOString().slice(0, 10),
    })),
  );
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = ThesisNoteInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { ticker, sector, thesis, thesisBullets, targetPrice, status, statusReason, thesisDate } =
    parsed.data;

  const note = await prisma.thesisNote.upsert({
    where: { ticker },
    create: {
      ticker,
      sector,
      thesis,
      thesisBullets,
      targetPrice,
      status: frontendStatusToDb(status),
      statusReason,
      thesisDate: new Date(thesisDate),
    },
    update: {
      sector,
      thesis,
      thesisBullets,
      targetPrice,
      status: frontendStatusToDb(status),
      statusReason,
      thesisDate: new Date(thesisDate),
    },
  });

  return NextResponse.json({
    ticker: note.ticker,
    sector: note.sector ?? undefined,
    thesis: note.thesis,
    thesisBullets: note.thesisBullets,
    targetPrice: Number(note.targetPrice),
    status: dbStatusToFrontend(note.status),
    statusReason: note.statusReason,
    thesisDate: note.thesisDate.toISOString().slice(0, 10),
  });
}

export async function DELETE(request: NextRequest) {
  const ticker = request.nextUrl.searchParams.get("ticker")?.trim().toUpperCase();
  if (!ticker) {
    return NextResponse.json({ error: "ticker query param is required" }, { status: 400 });
  }
  await prisma.thesisNote.deleteMany({ where: { ticker } });
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { prisma } from "@repo/db";

export const revalidate = 60;

export async function GET() {
  try {
    const entities = await prisma.entity.findMany({
      include: {
        outgoing: true,
      },
      orderBy: { createdAt: "asc" },
    });

    const nodes = entities.map((e) => ({
      id: e.id,
      label: e.label,
      type: e.type as string,
    }));

    const edges = entities.flatMap((e) =>
      e.outgoing.map((r) => ({
        from: r.fromId,
        to: r.toId,
        label: r.label,
        weight: Number(r.weight),
        direction: r.direction as string,
        kind: r.kind as string,
      }))
    );

    return NextResponse.json({ nodes, edges });
  } catch (err) {
    console.error("[api/graph] DB error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

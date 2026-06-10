import { prisma } from "@repo/db";

const result = await prisma.$queryRaw<[{ value: number }]>`SELECT 1 AS value`;
const value = result[0]?.value;

if (value !== 1) {
  console.error("Smoke test FAILED — unexpected result:", result);
  process.exit(1);
}

console.log("DB smoke test passed — Prisma + Neon connection OK");
await prisma.$disconnect();

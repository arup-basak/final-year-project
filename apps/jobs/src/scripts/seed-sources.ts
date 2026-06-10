import { seedSources } from "../seed";
import { prisma } from "@repo/db";

await seedSources();
await prisma.$disconnect();

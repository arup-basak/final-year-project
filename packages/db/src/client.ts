import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
config({ path: path.resolve(__dirname, "../../../.env") });

import { PrismaClient } from "./generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool, type PoolClient } from "pg";

// Strip sslmode from the URL so the explicit ssl option is the sole TLS config.
// pg + pg-connection-string can let the connection-string sslmode override the
// explicit ssl object, causing cert-chain errors against the RDS CA.
const rawUrl = process.env.DATABASE_URL ?? "";
const connectionString = rawUrl
  .replace(/\?sslmode=[^&]*&/, "?") // sslmode is first of multiple params
  .replace(/[?&]sslmode=[^&]*/g, ""); // sslmode is last or only param

const requiresSsl = /sslmode=(require|verify-ca|verify-full)/.test(rawUrl);

const pool = new Pool({
  connectionString: connectionString || undefined,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  statement_timeout: 10_000,
  ssl: requiresSsl ? { rejectUnauthorized: false } : undefined,
});

const adapter = new PrismaPg(pool);
export const prisma = new PrismaClient({ adapter });

pool
  .connect()
  .then((client: PoolClient) => {
    console.log("Database connected successfully");
    client.release();
  })
  .catch((err: Error) => {
    console.error("Database connection failed", err.message);
  });

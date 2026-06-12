import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import research from "./routes/research.js";

const app = new Hono();

app.use(logger());
app.use(
  "*",
  cors({
    origin: ["http://localhost:3000", "http://localhost:3001"],
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  })
);

app.get("/health", (c) => c.json({ status: "ok" }));
app.route("/research", research);

const port = Number(process.env.PORT ?? 3002);
console.log(`API server running on http://localhost:${port}`);

export default {
  port,
  fetch: app.fetch,
};

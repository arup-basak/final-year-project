import { Hono } from "hono";
import { z } from "zod";
import { runResearch } from "../graph/research.js";

const research = new Hono();

const QueryBody = z.object({
  query: z.string().min(10).max(500),
  history: z
    .array(z.object({ query: z.string(), summary: z.string() }))
    .max(5)
    .optional(),
});

research.post("/query", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = QueryBody.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: "query must be a string between 10 and 500 characters" }, 400);
  }

  const { query, history } = parsed.data;

  try {
    const result = await runResearch(query, history);
    return c.json(result);
  } catch (err) {
    console.error("Research graph failed:", err);
    return c.json({ error: "Analysis failed. Check API keys and try again." }, 500);
  }
});

export default research;

import { z } from "zod";
import { ThesisStatus as DbThesisStatus } from "@repo/db";
import type { ThesisStatus } from "./types";

export function dbStatusToFrontend(status: DbThesisStatus): ThesisStatus {
  return status === "at_risk" ? "at-risk" : status;
}

export function frontendStatusToDb(status: ThesisStatus): DbThesisStatus {
  return status === "at-risk" ? DbThesisStatus.at_risk : (status as DbThesisStatus);
}

export const ThesisNoteInput = z.object({
  ticker: z.string().trim().min(1).max(32).transform((s) => s.toUpperCase()),
  sector: z.string().trim().max(64).optional(),
  thesis: z.string().trim().min(1).max(2000),
  thesisBullets: z.array(z.string().trim().min(1).max(300)).max(6).default([]),
  targetPrice: z.number().positive(),
  status: z.enum(["intact", "at-risk", "broken"]),
  statusReason: z.string().trim().min(1).max(1000),
  thesisDate: z.string().refine((s) => !Number.isNaN(Date.parse(s)), "invalid date"),
});

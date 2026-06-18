/**
 * scripts/_env.ts
 *
 * Single source of truth for the project's environment configuration.
 *
 * The repo splits secrets across three files (root + two apps). This module
 * declares every file, its keys, and which service each key belongs to, then
 * exposes helpers to scaffold the files from their `.example` templates and to
 * validate that required keys are filled in.
 *
 * Imported by `scripts/setup.ts` and `scripts/check-env.ts`.
 */

import { existsSync, readFileSync, copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Absolute path to the monorepo root (scripts/ lives directly under it). */
export const ROOT = path.resolve(__dirname, "..");

/** Resolve a repo-relative path to an absolute one. */
export const fromRoot = (rel: string) => path.join(ROOT, rel);

export type Scope = "core" | "web" | "api" | "jobs";

export interface EnvKey {
  key: string;
  /** Which app/service breaks if this is missing. */
  scope: Scope;
  /** A missing required key is a problem; optional keys only inform. */
  required: boolean;
  /** Short human note shown in validation output. */
  note: string;
}

export interface EnvFileSpec {
  /** Repo-relative path of the real env file. */
  file: string;
  /** Repo-relative path of the template to copy from. */
  example: string;
  keys: EnvKey[];
}

/**
 * The full env manifest. Derived from the root `.env.example`, `turbo.json`
 * globalEnv, and the per-app `.env` files.
 *
 * The root `.env` is the important one: turbo's `globalEnv` and
 * `packages/db/src/client.ts` (which the seed uses) both read it. The per-app
 * `.env` files duplicate the subset each app needs when run standalone.
 */
export const ENV_FILES: EnvFileSpec[] = [
  {
    file: ".env",
    example: ".env.example",
    keys: [
      { key: "DATABASE_URL", scope: "core", required: true, note: "Neon Postgres pooled connection — schema push & seed need this" },
      { key: "UPSTASH_REDIS_REST_URL", scope: "jobs", required: true, note: "Upstash Redis REST URL (rate limiting in jobs)" },
      { key: "UPSTASH_REDIS_REST_TOKEN", scope: "jobs", required: true, note: "Upstash Redis REST token" },
      { key: "FINNHUB_API_KEY", scope: "web", required: true, note: "Finnhub market data (web)" },
      { key: "GEMINI_API_KEY", scope: "api", required: true, note: "Google Gemini key (api)" },
      { key: "GEMINI_MODEL", scope: "api", required: false, note: "Optional model override; defaults to gemini-3.1-flash" },
      { key: "TRIGGER_SECRET_KEY", scope: "jobs", required: true, note: "Trigger.dev secret key (jobs)" },
      { key: "TRIGGER_PROJECT_REF", scope: "jobs", required: true, note: "Trigger.dev project ref (jobs)" },
    ],
  },
  {
    file: "apps/api/.env",
    example: "apps/api/.env.example",
    keys: [
      { key: "GEMINI_API_KEY", scope: "api", required: true, note: "Google Gemini key (api)" },
      { key: "GEMINI_MODEL", scope: "api", required: false, note: "Optional model override; defaults to gemini-3.1-flash" },
    ],
  },
  {
    file: "apps/jobs/.env",
    example: "apps/jobs/.env.example",
    keys: [
      { key: "TRIGGER_SECRET_KEY", scope: "jobs", required: true, note: "Trigger.dev secret key (jobs)" },
      { key: "TRIGGER_PROJECT_REF", scope: "jobs", required: true, note: "Trigger.dev project ref (jobs)" },
    ],
  },
];

/** The one key without which DB push and seed cannot run at all. */
export const CRITICAL_KEY = "DATABASE_URL";

/**
 * Parse a `KEY=VALUE` env file into a map. Ignores blank lines and `#` comments.
 * Surrounding quotes are stripped. Returns `{}` if the file does not exist.
 */
export function parseEnvFile(absPath: string): Record<string, string> {
  if (!existsSync(absPath)) return {};
  const out: Record<string, string> = {};
  for (const raw of readFileSync(absPath, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

export interface ScaffoldResult {
  file: string;
  status: "created" | "would-create" | "exists" | "no-example";
}

/**
 * Copy each manifest file's template into place when the real file is missing.
 * Never overwrites an existing file. Returns what happened per file.
 *
 * With `dryRun`, nothing is written: a file that would be created is reported
 * as `would-create` instead.
 */
export function scaffold(dryRun = false): ScaffoldResult[] {
  return ENV_FILES.map(({ file, example }) => {
    const target = fromRoot(file);
    if (existsSync(target)) return { file, status: "exists" as const };
    const tmpl = fromRoot(example);
    if (!existsSync(tmpl)) return { file, status: "no-example" as const };
    if (dryRun) return { file, status: "would-create" as const };
    copyFileSync(tmpl, target);
    return { file, status: "created" as const };
  });
}

export interface FileValidation {
  file: string;
  exists: boolean;
  missingRequired: EnvKey[];
  missingOptional: EnvKey[];
}

/** A key is "missing" if the file lacks it or its value is empty. */
function isFilled(values: Record<string, string>, key: string): boolean {
  const v = values[key];
  return typeof v === "string" && v.trim().length > 0;
}

/** Validate every manifest file against what is actually filled in. */
export function validate(): FileValidation[] {
  return ENV_FILES.map(({ file, keys }) => {
    const abs = fromRoot(file);
    const exists = existsSync(abs);
    const values = parseEnvFile(abs);
    const missingRequired = keys.filter((k) => k.required && !isFilled(values, k.key));
    const missingOptional = keys.filter((k) => !k.required && !isFilled(values, k.key));
    return { file, exists, missingRequired, missingOptional };
  });
}

/** True if the critical DATABASE_URL is filled in the root `.env`. */
export function hasCriticalKey(): boolean {
  const root = ENV_FILES.find((f) => f.file === ".env");
  if (!root) return false;
  return isFilled(parseEnvFile(fromRoot(root.file)), CRITICAL_KEY);
}

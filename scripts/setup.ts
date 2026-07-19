/**
 * scripts/setup.ts
 *
 * One-command setup for the monorepo. Run with `bun run setup`.
 *
 * Takes a fresh clone to a runnable state:
 *   1. check prerequisites (bun)
 *   2. scaffold env files from their .example templates
 *   3. validate env (hard-stop if DATABASE_URL is missing)
 *   4. install dependencies
 *   5. generate the Prisma client
 *   6. push the schema to the database
 *   7. seed the knowledge graph and macro monitor
 *
 * Idempotent and safe to re-run. Mirrors the execSync style of
 * packages/db/src/migrate.ts.
 *
 * Flags:
 *   --dry-run        run checks (steps 1-3) only; touch nothing
 *   --skip-install   skip `bun install`
 *   --skip-seed      skip the knowledge-graph seed
 *   --yes            non-interactive (reserved; setup is already non-interactive)
 */

import { execSync } from "node:child_process";
import {
  ROOT,
  fromRoot,
  scaffold,
  validate,
  hasCriticalKey,
  CRITICAL_KEY,
} from "./_env.ts";

const C = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
};

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has("--dry-run");
const SKIP_INSTALL = args.has("--skip-install");
const SKIP_SEED = args.has("--skip-seed");

const EXPECTED_BUN = "1.3.14"; // from package.json "packageManager"

let step = 0;
function banner(title: string): void {
  step += 1;
  console.log(`\n${C.cyan}${C.bold}[${step}] ${title}${C.reset}`);
}
function ok(msg: string): void {
  console.log(`  ${C.green}✓${C.reset} ${msg}`);
}
function warn(msg: string): void {
  console.log(`  ${C.yellow}!${C.reset} ${msg}`);
}
function fail(msg: string): never {
  console.error(`\n${C.red}${C.bold}✗ Setup stopped:${C.reset} ${msg}\n`);
  process.exit(1);
}

/** Run a shell command from a repo-relative cwd, streaming output. */
function run(cmd: string, cwdRel = "."): void {
  console.log(`  ${C.dim}> ${cmd}${C.reset}`);
  execSync(cmd, { cwd: fromRoot(cwdRel), stdio: "inherit" });
}

/** Compare dotted version strings: -1 / 0 / 1. */
function cmpVersion(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return Math.sign(d);
  }
  return 0;
}

// ---------------------------------------------------------------------------

function step1Prerequisites(): void {
  banner("Prerequisites");
  let version = "";
  try {
    version = execSync("bun --version", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    fail(
      "`bun` is not installed or not on PATH. Install it from https://bun.sh",
    );
  }
  if (cmpVersion(version, EXPECTED_BUN) < 0) {
    warn(
      `bun ${version} is older than the pinned ${EXPECTED_BUN}; consider \`bun upgrade\`.`,
    );
  } else {
    ok(`bun ${version}`);
  }
  ok(`repo root: ${ROOT}`);
}

function step2ScaffoldEnv(): void {
  banner("Scaffold env files");
  for (const r of scaffold(DRY_RUN)) {
    if (r.status === "created") ok(`created ${r.file} from template`);
    else if (r.status === "would-create")
      console.log(
        `  ${C.dim}· ${r.file} would be created from template${C.reset}`,
      );
    else if (r.status === "exists")
      console.log(
        `  ${C.dim}· ${r.file} already present (left untouched)${C.reset}`,
      );
    else warn(`${r.file}: no template to copy from (skipped)`);
  }
}

function step3ValidateEnv(): void {
  banner("Validate env");
  const results = validate();
  const missingRequired = results.flatMap((r) => r.missingRequired);

  for (const r of results) {
    for (const k of r.missingRequired) {
      warn(
        `${r.file}: ${k.key} is empty ${C.dim}[${k.scope}] ${k.note}${C.reset}`,
      );
    }
  }

  if (!hasCriticalKey()) {
    fail(
      `${CRITICAL_KEY} is not set in .env — the database steps can't run.\n` +
        `  Fill it in (Neon pooled connection string), then re-run \`bun run setup\`.`,
    );
  }

  if (missingRequired.length === 0) {
    ok("all required keys are set");
  } else {
    warn(
      `${missingRequired.length} required key(s) still empty — setup will continue, ` +
        `but the affected app(s) won't fully work until you fill them in.`,
    );
  }
}

function step4Install(): void {
  banner("Install dependencies");
  if (SKIP_INSTALL) {
    console.log(`  ${C.dim}· skipped (--skip-install)${C.reset}`);
    return;
  }
  run("bun install");
  ok("dependencies installed");
}

function step5GeneratePrisma(): void {
  banner("Generate Prisma client");
  run("bun run db:generate");
  ok("Prisma client generated");
}

function step6PushSchema(): void {
  banner("Push schema to database");
  run("bun run db:push");
  ok("schema pushed (entities, entity_relations, trigger schema, …)");
}

function step7Seed(): void {
  banner("Seed knowledge graph and macro monitor");
  if (SKIP_SEED) {
    console.log(`  ${C.dim}· skipped (--skip-seed)${C.reset}`);
    return;
  }
  try {
    // Run directly in packages/db so it uses that workspace's prisma client.
    run("bun src/seed-kg.ts", "packages/db");
    ok("knowledge graph seeded");
  } catch {
    warn(
      "seed did not finish cleanly (e.g. transient Wikidata/network issue).",
    );
    warn("Re-run it any time with `bun run seed`.");
  }
  try {
    run("bun src/seed-macro.ts", "packages/db");
    ok("macro monitor seeded");
  } catch {
    warn("macro monitor seed did not finish cleanly.");
    warn("Re-run it any time with `bun run seed:macro`.");
  }
}

function done(): void {
  console.log(`\n${C.green}${C.bold}Setup complete.${C.reset}`);
  console.log(`\n${C.bold}Next steps${C.reset}`);
  console.log(
    `  ${C.cyan}bun run dev${C.reset}        ${C.dim}# web :3000, docs :3001, api :3002 (watch), jobs :3003 (watch)${C.reset}`,
  );
  console.log(
    `  ${C.cyan}bun run check-env${C.reset}  ${C.dim}# re-check which secrets are still missing${C.reset}`,
  );
  console.log(
    `  ${C.cyan}bun run seed${C.reset}       ${C.dim}# re-seed the knowledge graph${C.reset}`,
  );
  console.log(
    `  ${C.dim}cd packages/db && bun run db:studio   # browse the database${C.reset}`,
  );
  console.log("");
}

function main(): void {
  console.log(`${C.bold}${C.cyan}Final-year-project — setup${C.reset}`);
  if (DRY_RUN)
    console.log(
      `  ${C.dim}(dry run — checks only, nothing will be installed, pushed, or seeded)${C.reset}`,
    );
  step1Prerequisites();
  step2ScaffoldEnv();
  step3ValidateEnv();
  if (DRY_RUN) {
    console.log(
      `\n${C.green}${C.bold}Dry run complete.${C.reset} Re-run without ${C.cyan}--dry-run${C.reset} to install, push the schema, and seed.\n`,
    );
    return;
  }
  step4Install();
  step5GeneratePrisma();
  step6PushSchema();
  step7Seed();
  done();
}

main();

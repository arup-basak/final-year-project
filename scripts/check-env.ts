/**
 * scripts/check-env.ts
 *
 * Standalone environment validator. Run with `bun run check-env`.
 *
 * Reports, per env file, which required keys are still empty and which optional
 * keys are unset. Exits non-zero if any REQUIRED key is missing, so it can also
 * gate CI or a pre-dev check.
 */

import { ENV_FILES, validate, type FileValidation } from "./_env.ts";

const C = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
};

function printFile(v: FileValidation): void {
  const spec = ENV_FILES.find((f) => f.file === v.file)!;
  const total = spec.keys.length;
  const presence = v.exists ? "" : `${C.red}(file missing)${C.reset}`;
  console.log(`\n${C.bold}${v.file}${C.reset} ${presence}`);

  if (v.missingRequired.length === 0 && v.missingOptional.length === 0) {
    console.log(`  ${C.green}✓ all ${total} keys set${C.reset}`);
    return;
  }

  for (const k of v.missingRequired) {
    console.log(`  ${C.red}✗ ${k.key}${C.reset} ${C.dim}[${k.scope}] ${k.note}${C.reset}`);
  }
  for (const k of v.missingOptional) {
    console.log(`  ${C.yellow}○ ${k.key}${C.reset} ${C.dim}[${k.scope}, optional] ${k.note}${C.reset}`);
  }
}

function main(): void {
  console.log(`${C.cyan}${C.bold}Environment check${C.reset}`);

  const results = validate();
  results.forEach(printFile);

  const missingRequired = results.flatMap((r) => r.missingRequired);
  const missingOptional = results.flatMap((r) => r.missingOptional);

  console.log(`\n${C.bold}Summary${C.reset}`);
  if (missingRequired.length === 0) {
    console.log(`  ${C.green}✓ all required keys are set${C.reset}`);
  } else {
    const byScope = [...new Set(missingRequired.map((k) => k.scope))].join(", ");
    console.log(`  ${C.red}✗ ${missingRequired.length} required key(s) missing${C.reset} ${C.dim}(affects: ${byScope})${C.reset}`);
  }
  if (missingOptional.length > 0) {
    console.log(`  ${C.yellow}○ ${missingOptional.length} optional key(s) unset${C.reset}`);
  }
  console.log("");

  process.exit(missingRequired.length === 0 ? 0 : 1);
}

main();

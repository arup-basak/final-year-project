import { config } from "dotenv";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const monorepoRoot = path.resolve(root, "../..");

config({ path: path.join(monorepoRoot, ".env") });

function run(cmd: string) {
  console.log(`> ${cmd}`);
  execSync(cmd, { cwd: root, stdio: "inherit" });
}

const mode = process.argv[2] ?? "deploy";

if (mode === "dev") {
  const name = process.argv[3];
  run(`prisma migrate dev${name ? ` --name ${name}` : ""}`);
} else if (mode === "deploy") {
  run("prisma migrate deploy");
} else if (mode === "reset") {
  run("prisma migrate reset --force");
} else {
  console.error(`Unknown mode: ${mode}. Use dev | deploy | reset`);
  process.exit(1);
}

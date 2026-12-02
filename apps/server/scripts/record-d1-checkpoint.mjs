import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";

parseArgs();
const serverRoot = resolve(import.meta.dirname, "..");
const output = execFileSync(
  "bun",
  [
    "--no-env-file",
    "--silent",
    "run",
    "wrangler",
    "d1",
    "time-travel",
    "info",
    "working-cv-db",
    "--json",
  ],
  {
    cwd: serverRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  },
);
const { bookmark } = JSON.parse(output);
if (typeof bookmark !== "string" || !bookmark)
  throw new Error("D1 did not return a recovery bookmark");
const directory = resolve(serverRoot, ".artifacts/recovery-checkpoints");
mkdirSync(directory, { recursive: true, mode: 0o700 });
const recordedAt = new Date().toISOString();
const path = resolve(directory, `${recordedAt.replaceAll(":", "-")}.json`);
writeFileSync(
  path,
  JSON.stringify({ version: 1, database: "working-cv-db", bookmark, recordedAt }, null, 2) + "\n",
  { flag: "wx", mode: 0o600 },
);
console.log(`Pre-migration recovery bookmark recorded: ${path}`);

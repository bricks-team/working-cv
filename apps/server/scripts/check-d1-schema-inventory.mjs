import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { assertD1Schema, readD1Schema } from "./lib/d1-schema-inventory.mjs";
import { readD1Rows, readD1Target } from "./lib/remote-d1-query.ts";

const serverRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { remote, persistTo } = readD1Target();

function executeInventory(queries) {
  const args = [
    "wrangler",
    "d1",
    "execute",
    "working-cv-db",
    remote ? "--remote" : "--local",
    "--command",
    queries.join(";\n"),
    "--json",
  ];

  if (persistTo) args.push("--persist-to", persistTo);

  const output = execFileSync("bun", ["--no-env-file", "--silent", "run", ...args], {
    cwd: serverRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
  try {
    return readD1Rows(JSON.parse(output), queries.length);
  } catch (cause) {
    throw new Error(`D1 schema inventory query failed: ${output.trim()}`, { cause });
  }
}

assertD1Schema(readD1Schema((query) => executeInventory([query]), executeInventory));
console.log(
  `D1 schema objects, columns, constraints, foreign keys and indexes match (${remote ? "remote" : "local"}).`,
);

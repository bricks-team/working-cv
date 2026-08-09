import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  assertD1SchemaColumns,
  assertD1SchemaInventory,
  D1_SCHEMA_COLUMN_INVENTORY_QUERIES,
  D1_SCHEMA_INVENTORY_QUERY,
  EXPECTED_D1_SCHEMA_COLUMNS,
  EXPECTED_D1_SCHEMA_INVENTORY,
} from "./lib/d1-schema-inventory.mjs";

const serverRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const remote = process.argv.includes("--remote");
const local = process.argv.includes("--local");

if (remote === local) {
  throw new Error("Choose exactly one D1 target with --local or --remote");
}

const persistToIndex = process.argv.indexOf("--persist-to");
const persistTo = persistToIndex === -1 ? undefined : process.argv[persistToIndex + 1];

if (remote && persistTo) {
  throw new Error("--persist-to is only valid with --local");
}

if (persistToIndex !== -1 && !persistTo) {
  throw new Error("--persist-to requires a directory");
}

function executeInventory(query) {
  const args = [
    "wrangler",
    "d1",
    "execute",
    "working-cv-db",
    remote ? "--remote" : "--local",
    "--command",
    query,
    "--json",
  ];

  if (persistTo) args.push("--persist-to", persistTo);

  const output = execFileSync("yarn", args, {
    cwd: serverRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
  const results = JSON.parse(output);
  if (!Array.isArray(results) || results.some((result) => !result.success)) {
    throw new Error(`D1 inventory query failed: ${output}`);
  }
  return results.flatMap((result) => result.results ?? []);
}

assertD1SchemaInventory(executeInventory(D1_SCHEMA_INVENTORY_QUERY));
assertD1SchemaColumns(
  D1_SCHEMA_COLUMN_INVENTORY_QUERIES.flatMap(({ query }) => executeInventory(query)),
);
console.log(
  `D1 schema inventory matches ${EXPECTED_D1_SCHEMA_INVENTORY.length} application-owned objects and ${EXPECTED_D1_SCHEMA_COLUMNS.length} columns (${remote ? "remote" : "local"}).`,
);

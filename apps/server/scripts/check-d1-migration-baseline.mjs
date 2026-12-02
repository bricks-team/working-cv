import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  assertCurrentD1MigrationBaseline,
  CURRENT_D1_MIGRATIONS,
} from "./lib/d1-migration-baseline.mjs";
import { readD1Rows, readD1Target } from "./lib/remote-d1-query.ts";

const serverRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { remote, persistTo } = readD1Target();

function execute(query) {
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

  const output = execFileSync("bun", ["--no-env-file", "--silent", "run", ...args], {
    cwd: serverRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
  return readD1Rows(JSON.parse(output), 1);
}

const migrationTable = execute(
  "SELECT name FROM sqlite_schema WHERE type = 'table' AND name = 'd1_migrations';",
);
const appliedMigrations =
  migrationTable.length === 0
    ? []
    : execute("SELECT name FROM d1_migrations ORDER BY id;").map(({ name }) => name);

assertCurrentD1MigrationBaseline(appliedMigrations);
console.log(
  `D1 migration records match ${appliedMigrations.length}/${CURRENT_D1_MIGRATIONS.length} current migrations (${remote ? "remote" : "local"}).`,
);

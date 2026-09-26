import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const drizzleDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "../../drizzle");

export const CURRENT_D1_MIGRATIONS = readdirSync(drizzleDirectory)
  .filter((file) => file.endsWith(".sql"))
  .toSorted();

export function assertCurrentD1MigrationBaseline(appliedMigrations) {
  const expectedPrefix = CURRENT_D1_MIGRATIONS.slice(0, appliedMigrations.length);
  assert.deepEqual(
    appliedMigrations,
    expectedPrefix,
    "D1 migration records do not match the checked-in migration sequence.",
  );
}

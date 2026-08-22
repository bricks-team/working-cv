import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const drizzleDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "../../drizzle");

/**
 * Read from disk so a new migration cannot leave the deployment guard behind.
 * `d1-migrations.test.mjs` owns the allow list that decides which files may exist.
 */
export const CURRENT_D1_MIGRATIONS = readdirSync(drizzleDirectory)
  .filter((file) => file.endsWith(".sql"))
  .toSorted();

export function assertCurrentD1MigrationBaseline(appliedMigrations) {
  const expectedPrefix = CURRENT_D1_MIGRATIONS.slice(0, appliedMigrations.length);
  assert.deepEqual(
    appliedMigrations,
    expectedPrefix,
    "D1 migration records do not match the current baseline. Complete the controlled D1 baseline cutover before deploying.",
  );
}

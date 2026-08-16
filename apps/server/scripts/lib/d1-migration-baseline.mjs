import assert from "node:assert/strict";

export const CURRENT_D1_MIGRATIONS = ["0000_current.sql", "0001_directory-data.sql"];

export function assertCurrentD1MigrationBaseline(appliedMigrations) {
  const expectedPrefix = CURRENT_D1_MIGRATIONS.slice(0, appliedMigrations.length);
  assert.deepEqual(
    appliedMigrations,
    expectedPrefix,
    "D1 migration records do not match the current baseline. Complete the controlled D1 baseline cutover before deploying.",
  );
}

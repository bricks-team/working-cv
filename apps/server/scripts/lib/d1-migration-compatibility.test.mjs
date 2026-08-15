import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const drizzleDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "../../drizzle");

describe("D1 migration compatibility", () => {
  it("does not add columns with expression defaults", () => {
    const incompatibleStatements = readdirSync(drizzleDirectory)
      .filter((file) => file.endsWith(".sql"))
      .flatMap((file) =>
        readFileSync(resolve(drizzleDirectory, file), "utf8")
          .split("--> statement-breakpoint")
          .map((statement) => statement.trim())
          .filter(
            (statement) =>
              /^ALTER TABLE\b/i.test(statement) &&
              /\bADD\b/i.test(statement) &&
              /\bDEFAULT\s*\(/i.test(statement),
          )
          .map((statement) => `${file}: ${statement}`),
      );

    assert.deepEqual(incompatibleStatements, [], "D1 rejects expression defaults on added columns");
  });

  it("replaces recovery state instead of copying incompatible envelopes", () => {
    const migration = readFileSync(
      resolve(drizzleDirectory, "0009_current-security-state.sql"),
      "utf8",
    );

    assert.match(migration, /DROP TABLE `account_recovery_key`/);
    assert.doesNotMatch(migration, /INSERT INTO `__new_account_recovery_key`/);
    assert.match(migration, /DELETE FROM session/);
    assert.match(migration, /DELETE FROM verification/);
    assert.match(migration, /SET access_token = NULL/);
  });

  it("preserves public CVs while replacing encrypted document storage", () => {
    const migration = readFileSync(resolve(drizzleDirectory, "0015_slim_black_queen.sql"), "utf8");

    assert.match(migration, /CREATE TABLE `cv_document`/);
    assert.match(migration, /INSERT INTO `cv_document`[\s\S]+FROM `public_cv`/);
    assert.match(migration, /INSERT INTO `cv_document`[\s\S]+FROM `encrypted_cv_document`/);
    assert.match(migration, /DROP TABLE `account_recovery_key`/);
    assert.match(migration, /DROP TABLE `encrypted_cv_document`/);
  });
});

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const drizzleDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "../../drizzle");
const migrationFiles = readdirSync(drizzleDirectory)
  .filter((file) => file.endsWith(".sql"))
  .toSorted();

describe("D1 migrations", () => {
  it("contains only the current schema, directory data and view analytics", () => {
    assert.deepEqual(migrationFiles, [
      "0000_current.sql",
      "0001_directory-data.sql",
      "0002_cv-view-analytics.sql",
    ]);

    const migrations = migrationFiles
      .map((file) => readFileSync(resolve(drizzleDirectory, file), "utf8"))
      .join("\n");

    assert.doesNotMatch(migrations, /\b(?:ALTER|DROP)\s+TABLE\b/i);
  });

  it("does not add columns with expression defaults", () => {
    const incompatibleStatements = migrationFiles.flatMap((file) =>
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
});

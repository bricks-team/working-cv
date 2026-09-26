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
  it("matches the generated migration journal in order", () => {
    const journal = JSON.parse(
      readFileSync(resolve(drizzleDirectory, "meta/_journal.json"), "utf8"),
    );
    assert.deepEqual(
      migrationFiles,
      journal.entries.map(({ tag }) => `${tag}.sql`),
    );
  });

  it("never drops or rewrites an existing table", () => {
    const migrations = migrationFiles
      .map((file) => readFileSync(resolve(drizzleDirectory, file), "utf8"))
      .join("\n");

    // Additive columns are safe on D1, but dropping or renaming loses stored data.
    assert.doesNotMatch(migrations, /\bDROP\s+TABLE\b/i);
    for (const statement of migrations.split("--> statement-breakpoint")) {
      if (!/^\s*ALTER TABLE\b/i.test(statement)) continue;
      assert.match(statement.trim(), /^ALTER TABLE\s+`?\w+`?\s+ADD\b/i);
    }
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

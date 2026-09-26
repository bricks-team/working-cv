import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertCurrentD1MigrationBaseline,
  CURRENT_D1_MIGRATIONS,
} from "./d1-migration-baseline.mjs";

describe("D1 migration baseline", () => {
  it("accepts a fresh database and ordered current progress", () => {
    assert.doesNotThrow(() => assertCurrentD1MigrationBaseline([]));
    assert.doesNotThrow(() => assertCurrentD1MigrationBaseline(CURRENT_D1_MIGRATIONS.slice(0, 1)));
    assert.doesNotThrow(() => assertCurrentD1MigrationBaseline(CURRENT_D1_MIGRATIONS));
  });

  it("rejects migration records outside the current baseline", () => {
    assert.throws(
      () => assertCurrentD1MigrationBaseline(["0000_unknown.sql"]),
      /D1 migration records do not match the checked-in migration sequence/,
    );
    assert.throws(
      () => assertCurrentD1MigrationBaseline([...CURRENT_D1_MIGRATIONS, "0002_unknown.sql"]),
      /D1 migration records do not match the checked-in migration sequence/,
    );
  });
});

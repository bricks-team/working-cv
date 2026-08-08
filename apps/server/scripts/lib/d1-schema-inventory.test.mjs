import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertD1SchemaInventory,
  compareD1SchemaInventory,
  D1_SCHEMA_INVENTORY_QUERY,
  EXPECTED_D1_SCHEMA_INVENTORY,
} from "./d1-schema-inventory.mjs";

describe("D1 schema inventory", () => {
  it("accepts the exact application-owned inventory", () => {
    assert.doesNotThrow(() => assertD1SchemaInventory(EXPECTED_D1_SCHEMA_INVENTORY));
  });

  it("reports unexpected legacy objects by exact name", () => {
    const inventory = [
      ...EXPECTED_D1_SCHEMA_INVENTORY,
      { type: "table", name: "project", table: "project" },
    ];

    assert.throws(() => assertD1SchemaInventory(inventory), /Unexpected: table project on project/);
  });

  it("reports missing indexes and triggers by exact name", () => {
    const inventory = EXPECTED_D1_SCHEMA_INVENTORY.filter(
      ({ name }) => name !== "session_user_id_idx" && name !== "prevent_reserved_username_update",
    );

    assert.throws(() => assertD1SchemaInventory(inventory), /Missing: index session_user_id_idx/);
    assert.throws(
      () => assertD1SchemaInventory(inventory),
      /Missing: trigger prevent_reserved_username_update/,
    );
  });

  it("ignores Cloudflare, D1, and SQLite-owned objects", () => {
    const inventory = [
      ...EXPECTED_D1_SCHEMA_INVENTORY,
      { type: "table", name: "_cf_KV", table: "_cf_KV" },
      { type: "table", name: "_cf_METADATA", table: "_cf_METADATA" },
      { type: "table", name: "d1_migrations", table: "d1_migrations" },
      { type: "table", name: "sqlite_sequence", table: "sqlite_sequence" },
      { type: "index", name: "sqlite_autoindex_user_1", table: "user" },
    ];

    assert.deepEqual(compareD1SchemaInventory(inventory), { missing: [], unexpected: [] });
  });

  it("uses a read-only inventory query", () => {
    assert.match(D1_SCHEMA_INVENTORY_QUERY, /^SELECT\b/);
    assert.doesNotMatch(
      D1_SCHEMA_INVENTORY_QUERY,
      /\b(?:ALTER|CREATE|DELETE|DROP|INSERT|REPLACE|UPDATE)\b/,
    );
  });
});

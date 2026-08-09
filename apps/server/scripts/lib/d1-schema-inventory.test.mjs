import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertD1SchemaColumns,
  assertD1SchemaInventory,
  compareD1SchemaColumns,
  compareD1SchemaInventory,
  D1_SCHEMA_COLUMN_INVENTORY_QUERIES,
  D1_SCHEMA_INVENTORY_QUERY,
  EXPECTED_D1_SCHEMA_COLUMNS,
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

  it("reports missing indexes by exact name", () => {
    const inventory = EXPECTED_D1_SCHEMA_INVENTORY.filter(
      ({ name }) => name !== "session_user_id_idx",
    );

    assert.throws(() => assertD1SchemaInventory(inventory), /Missing: index session_user_id_idx/);
  });

  it("accepts the exact application-owned column inventory", () => {
    assert.doesNotThrow(() => assertD1SchemaColumns(EXPECTED_D1_SCHEMA_COLUMNS));
  });

  it("reports unexpected legacy columns by exact name", () => {
    const inventory = [...EXPECTED_D1_SCHEMA_COLUMNS, { column: "legacy_id", table: "public_cv" }];

    assert.throws(() => assertD1SchemaColumns(inventory), /Unexpected: column public_cv.legacy_id/);
  });

  it("reports missing application columns by exact name", () => {
    const inventory = EXPECTED_D1_SCHEMA_COLUMNS.filter(
      ({ column, table }) => !(table === "public_cv" && column === "payload"),
    );

    assert.throws(() => assertD1SchemaColumns(inventory), /Missing: column public_cv.payload/);
  });

  it("ignores columns on system and already-rejected legacy tables", () => {
    const inventory = [
      ...EXPECTED_D1_SCHEMA_COLUMNS,
      { column_name: "value", table_name: "_cf_KV" },
      { column_name: "slug", table_name: "username_redirect" },
    ];

    assert.deepEqual(compareD1SchemaColumns(inventory), { missing: [], unexpected: [] });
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
    for (const query of [
      D1_SCHEMA_INVENTORY_QUERY,
      ...D1_SCHEMA_COLUMN_INVENTORY_QUERIES.map(({ query: columnQuery }) => columnQuery),
    ]) {
      assert.match(query, /^SELECT\b/);
      assert.doesNotMatch(query, /\b(?:ALTER|CREATE|DELETE|DROP|INSERT|REPLACE|UPDATE)\b/);
    }
  });
});

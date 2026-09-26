import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import {
  assertD1Schema,
  createMigrationDatabase,
  expectedD1Schema,
  readD1Schema,
} from "./d1-schema-inventory.mjs";

const expected = expectedD1Schema();

function schemaFor(sql) {
  const database = new DatabaseSync(":memory:");
  try {
    database.exec(sql);
    return readD1Schema((query) => database.prepare(query).all());
  } finally {
    database.close();
  }
}

const priorityIndex = `CREATE INDEX company_priority_idx ON company (search_priority DESC, name COLLATE NOCASE) WHERE search_priority > 0;`;
const freshPrioritySchema = schemaFor(`CREATE TABLE company (
  id TEXT PRIMARY KEY NOT NULL,
  search_priority INTEGER DEFAULT 0 NOT NULL,
  name TEXT NOT NULL,
  CONSTRAINT company_priority_check CHECK("company"."search_priority" BETWEEN 0 AND 1000)
); ${priorityIndex}`);
function alteredPrioritySchema(check = "search_priority BETWEEN 0 AND 1000") {
  return schemaFor(`CREATE TABLE company (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL);
    ALTER TABLE company ADD COLUMN search_priority INTEGER DEFAULT 0 NOT NULL CHECK (${check});
    ${priorityIndex}`);
}

test("accepts ALTER-added column order and unnamed inline CHECK without a table qualifier", () => {
  const altered = alteredPrioritySchema();
  assert.notEqual(
    altered.columns.find(({ column_name }) => column_name === "search_priority").position,
    freshPrioritySchema.columns.find(({ column_name }) => column_name === "search_priority")
      .position,
  );
  assertD1Schema(altered, freshPrioritySchema);
});

test("accepts renamed CHECK constraints and reordered independent table definitions", () => {
  const renamed = schemaFor(`CREATE TABLE company (
    name TEXT NOT NULL,
    id TEXT PRIMARY KEY NOT NULL,
    search_priority INTEGER DEFAULT 0 NOT NULL,
    CONSTRAINT renamed_priority_check CHECK(search_priority BETWEEN 0 AND 1000)
  ); ${priorityIndex}`);
  assertD1Schema(renamed, freshPrioritySchema);
});

test("still rejects changed or omitted inline CHECK expressions", () => {
  assert.throws(
    () =>
      assertD1Schema(
        alteredPrioritySchema("search_priority BETWEEN 0 AND 999"),
        freshPrioritySchema,
      ),
    /objects drift/,
  );
  const omitted =
    schemaFor(`CREATE TABLE company (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL);
    ALTER TABLE company ADD COLUMN search_priority INTEGER DEFAULT 0 NOT NULL; ${priorityIndex}`);
  assert.throws(() => assertD1Schema(omitted, freshPrioritySchema), /objects drift/);
});

test("preserves nested expressions and string literals containing SQL punctuation", () => {
  const expression = `CHECK(length(name) > 0 AND instr(name, 'company.search_priority,(X)') = 0)`;
  const original = schemaFor(`CREATE TABLE company (name TEXT ${expression})`);
  const named = schemaFor(`CREATE TABLE company (name TEXT, CONSTRAINT renamed ${expression})`);
  assertD1Schema(named, original);
  const changed = schemaFor(`CREATE TABLE company (name TEXT ${expression.replace("(X)", "(x)")})`);
  assert.throws(() => assertD1Schema(changed, original), /objects drift/);
});

test("retains composite primary-key and index column order checks", () => {
  const original = schemaFor(
    "CREATE TABLE sample (a TEXT NOT NULL, b TEXT NOT NULL, PRIMARY KEY (a, b)); CREATE INDEX sample_idx ON sample (a, b);",
  );
  const primaryChanged = schemaFor(
    "CREATE TABLE sample (a TEXT NOT NULL, b TEXT NOT NULL, PRIMARY KEY (b, a)); CREATE INDEX sample_idx ON sample (a, b);",
  );
  const indexChanged = schemaFor(
    "CREATE TABLE sample (a TEXT NOT NULL, b TEXT NOT NULL, PRIMARY KEY (a, b)); CREATE INDEX sample_idx ON sample (b, a);",
  );
  assert.throws(() => assertD1Schema(primaryChanged, original), /drift detected/);
  assert.throws(() => assertD1Schema(indexChanged, original), /drift detected/);
});

test("accepts the complete migration schema and ignores platform-owned tables", () => {
  const database = createMigrationDatabase();
  try {
    database.exec("CREATE TABLE _cf_KV (key TEXT PRIMARY KEY, value TEXT);");
    assertD1Schema(
      readD1Schema((sql) => database.prepare(sql).all()),
      expected,
    );
  } finally {
    database.close();
  }
});

for (const [section, field, replacement] of [
  ["columns", "column_type", "BLOB"],
  ["columns", "required", 99],
  ["columns", "default_value", "'changed'"],
  ["columns", "primary_key", 99],
  ["foreignKeys", "on_delete", "RESTRICT"],
  ["indexColumns", "column_name", "wrong_column"],
  ["indexes", "is_unique", 99],
]) {
  test(`rejects ${section}.${field} drift even when object names match`, () => {
    const drifted = structuredClone(expected);
    drifted[section][0][field] = replacement;
    assert.throws(() => assertD1Schema(drifted, expected), /drift detected/);
  });
}

test("rejects removed CHECK constraints", () => {
  const drifted = structuredClone(expected);
  const document = drifted.objects.find(({ name }) => name === "cv_document");
  document.sql = document.sql.replace('CHECK("cv_document"."version" = 1)', "CHECK(1 = 1)");
  assert.notEqual(document.sql, expected.objects.find(({ name }) => name === "cv_document").sql);
  assert.throws(() => assertD1Schema(drifted, expected), /objects drift/);
});

test("rejects an index with the same name but a different target column", () => {
  const database = createMigrationDatabase();
  try {
    database.exec(
      "DROP INDEX session_user_id_idx; CREATE INDEX session_user_id_idx ON session(token);",
    );
    assert.throws(
      () =>
        assertD1Schema(
          readD1Schema((sql) => database.prepare(sql).all()),
          expected,
        ),
      /drift detected/,
    );
  } finally {
    database.close();
  }
});

test("uses read-only inspection queries", () => {
  const queries = [];
  const database = createMigrationDatabase();
  try {
    readD1Schema((sql) => {
      queries.push(sql);
      return database.prepare(sql).all();
    });
  } finally {
    database.close();
  }
  for (const sql of queries) {
    assert.match(sql, /^SELECT\b/);
    assert.doesNotMatch(sql, /\b(?:ALTER|CREATE|DELETE|DROP|INSERT|REPLACE|UPDATE)\b/);
  }
});

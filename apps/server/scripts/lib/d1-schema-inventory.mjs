import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { CURRENT_D1_MIGRATIONS } from "./d1-migration-baseline.mjs";

export const D1_SCHEMA_INVENTORY_QUERY = `SELECT type, name, tbl_name AS table_name, sql FROM sqlite_schema
  WHERE type IN ('table', 'index', 'trigger', 'view') ORDER BY type, name;`;
const sections = ["objects", "columns", "foreignKeys", "indexes", "indexColumns"];

function sqlString(value) {
  return `'${value.replaceAll("'", "''")}'`;
}

function isSystemTable(name) {
  return name.startsWith("sqlite_") || name.startsWith("_cf_") || name === "d1_migrations";
}

function normalizeSql(sql) {
  if (sql == null) return null;
  return (sql.match(/'(?:''|[^'])*'|"(?:""|[^"])*"|`(?:``|[^`])*`|\s+|./gs) ?? [])
    .map((token) => {
      if (token.startsWith("'")) return token;
      if (token.startsWith('"') || token.startsWith("`")) return token.slice(1, -1).toLowerCase();
      return token.trim().toLowerCase();
    })
    .join("");
}

function tableTokens(sql) {
  return (
    sql.match(/'(?:''|[^'])*'|"(?:""|[^"])*"|`(?:``|[^`])*`|\[[^\]]*\]|[\w$]+|[^\s]/g) ?? []
  ).map((token) => {
    if (token.startsWith("'")) return token;
    if (['"', "`", "["].includes(token[0])) return token.slice(1, -1).toLowerCase();
    return token.toLowerCase();
  });
}

function closingParenthesis(tokens, opening) {
  let depth = 0;
  for (let index = opening; index < tokens.length; index += 1) {
    if (tokens[index] === "(") depth += 1;
    if (tokens[index] === ")" && --depth === 0) return index;
  }
  throw new Error("Invalid table definition in D1 schema inventory");
}

/** ALTER TABLE may change physical column order and inline otherwise equivalent CHECKs. */
function normalizeTableSql(sql, table) {
  const tokens = tableTokens(sql);
  const opening = tokens.indexOf("(");
  const closing = closingParenthesis(tokens, opening);
  const definitions = [];
  const checks = [];
  let definition = [];
  for (let index = opening + 1; index < closing; index += 1) {
    const token = tokens[index];
    if (token === "constraint") {
      index += 1;
    } else if (token === "check" && tokens[index + 1] === "(") {
      const end = closingParenthesis(tokens, index + 1);
      const expression = tokens
        .slice(index + 2, end)
        .filter(
          (value, offset, items) =>
            !(value === table.toLowerCase() && items[offset + 1] === ".") &&
            !(value === "." && items[offset - 1] === table.toLowerCase()),
        );
      checks.push(JSON.stringify(expression));
      index = end;
    } else if (token === "(") {
      const end = closingParenthesis(tokens, index);
      definition.push(...tokens.slice(index, end + 1));
      index = end;
    } else if (token === ",") {
      if (definition.length) definitions.push(JSON.stringify(definition));
      definition = [];
    } else {
      definition.push(token);
    }
  }
  if (definition.length) definitions.push(JSON.stringify(definition));
  return JSON.stringify({
    declaration: tokens.slice(0, opening),
    definitions: definitions.toSorted(),
    checks: checks.toSorted(),
    options: tokens.slice(closing + 1),
  });
}

function normalizeSnapshot(snapshot) {
  return Object.fromEntries(
    sections.map((section) => [
      section,
      snapshot[section]
        .filter(({ table_name: table }) => !isSystemTable(table))
        .map((row) =>
          Object.fromEntries(
            Object.entries(row)
              .filter(
                ([key]) =>
                  !(section === "columns" && key === "position") &&
                  !(section === "indexColumns" && key === "cid" && row.column_name != null),
              )
              .map(([key, value]) => [
                key,
                key === "sql" && row.type === "table"
                  ? normalizeTableSql(value, row.table_name)
                  : key === "sql" || key === "default_value"
                    ? normalizeSql(value)
                    : value,
              ]),
          ),
        )
        .toSorted((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right))),
    ]),
  );
}

export function readD1Schema(query, queryBatch = (queries) => queries.flatMap(query)) {
  const objects = query(D1_SCHEMA_INVENTORY_QUERY);
  const tables = objects
    .filter(({ type, table_name: table }) => type === "table" && !isSystemTable(table))
    .map(({ name }) => name);
  const union = (queries) => {
    const rows = [];
    for (let offset = 0; offset < queries.length; offset += 8) {
      rows.push(...queryBatch(queries.slice(offset, offset + 8)));
    }
    return rows;
  };
  const columns = union(
    tables.map(
      (table) => `SELECT ${sqlString(table)} AS table_name, cid AS position, name AS column_name,
    type AS column_type, "notnull" AS required, dflt_value AS default_value, pk AS primary_key
    FROM pragma_table_info(${sqlString(table)})`,
    ),
  );
  const foreignKeys = union(
    tables.map(
      (table) => `SELECT ${sqlString(table)} AS table_name, id, seq, "table" AS target_table,
    "from" AS source_column, "to" AS target_column, on_update, on_delete, match
    FROM pragma_foreign_key_list(${sqlString(table)})`,
    ),
  );
  const indexes = union(
    tables.map(
      (
        table,
      ) => `SELECT ${sqlString(table)} AS table_name, name AS index_name, "unique" AS is_unique,
    origin, partial FROM pragma_index_list(${sqlString(table)})`,
    ),
  );
  const indexColumns = union(
    indexes.map(
      ({ table_name: table, index_name: index }) => `SELECT ${sqlString(table)} AS table_name,
    ${sqlString(index)} AS index_name, seqno AS position, cid, name AS column_name,
    "desc" AS descending, coll AS collation, "key" AS key_column FROM pragma_index_xinfo(${sqlString(index)})`,
    ),
  );
  return { objects, columns, foreignKeys, indexes, indexColumns };
}

export function createMigrationDatabase(migrations = CURRENT_D1_MIGRATIONS) {
  const database = new DatabaseSync(":memory:");
  try {
    for (const migration of migrations) {
      database.exec(readFileSync(new URL(`../../drizzle/${migration}`, import.meta.url), "utf8"));
    }
    return database;
  } catch (error) {
    database.close();
    throw error;
  }
}

export function expectedD1Schema() {
  const database = createMigrationDatabase();
  try {
    return readD1Schema((sql) => database.prepare(sql).all());
  } finally {
    database.close();
  }
}

export function assertD1Schema(actual, expected = expectedD1Schema()) {
  const normalizedActual = normalizeSnapshot(actual);
  const normalizedExpected = normalizeSnapshot(expected);
  for (const section of sections) {
    assert.deepEqual(
      normalizedActual[section],
      normalizedExpected[section],
      `D1 schema ${section} drift detected`,
    );
  }
}

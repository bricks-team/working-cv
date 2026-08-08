import assert from "node:assert/strict";

export const D1_SCHEMA_INVENTORY_QUERY = `SELECT type, name, tbl_name
FROM sqlite_schema
WHERE type IN ('table', 'index', 'trigger')
ORDER BY type, name;`;

export const EXPECTED_D1_SCHEMA_INVENTORY = [
  { type: "index", name: "account_recovery_key_user_id_unique", table: "account_recovery_key" },
  { type: "index", name: "account_user_id_idx", table: "account" },
  {
    type: "index",
    name: "encrypted_cv_document_user_id_unique",
    table: "encrypted_cv_document",
  },
  { type: "index", name: "public_cv_user_id_unique", table: "public_cv" },
  { type: "index", name: "session_token_unique", table: "session" },
  { type: "index", name: "session_user_id_idx", table: "session" },
  { type: "index", name: "user_email_unique", table: "user" },
  { type: "index", name: "user_username_unique", table: "user" },
  { type: "index", name: "username_redirect_user_id_idx", table: "username_redirect" },
  { type: "index", name: "verification_expires_at_idx", table: "verification" },
  { type: "table", name: "account", table: "account" },
  { type: "table", name: "account_recovery_key", table: "account_recovery_key" },
  { type: "table", name: "encrypted_cv_document", table: "encrypted_cv_document" },
  { type: "table", name: "public_cv", table: "public_cv" },
  { type: "table", name: "session", table: "session" },
  { type: "table", name: "user", table: "user" },
  { type: "table", name: "username_redirect", table: "username_redirect" },
  { type: "table", name: "verification", table: "verification" },
  { type: "trigger", name: "prevent_reserved_username_update", table: "user" },
];

function normalizeObject({ name, table, tbl_name: tableName, type }) {
  return { name, table: table ?? tableName, type };
}

function inventoryKey({ name, table, type }) {
  return `${type}:${name}:${table}`;
}

function isSystemOwned({ name, table }) {
  return (
    name.startsWith("sqlite_") ||
    name.startsWith("_cf_") ||
    table.startsWith("sqlite_") ||
    table.startsWith("_cf_") ||
    name === "d1_migrations" ||
    table === "d1_migrations"
  );
}

export function compareD1SchemaInventory(actualObjects) {
  const expectedByKey = new Map(
    EXPECTED_D1_SCHEMA_INVENTORY.map((object) => [inventoryKey(object), object]),
  );
  const actual = actualObjects.map(normalizeObject).filter((object) => !isSystemOwned(object));
  const actualByKey = new Map(actual.map((object) => [inventoryKey(object), object]));

  return {
    missing: EXPECTED_D1_SCHEMA_INVENTORY.filter(
      (object) => !actualByKey.has(inventoryKey(object)),
    ),
    unexpected: actual.filter((object) => !expectedByKey.has(inventoryKey(object))),
  };
}

function formatObject({ name, table, type }) {
  return `${type} ${name} on ${table}`;
}

export function assertD1SchemaInventory(actualObjects) {
  const { missing, unexpected } = compareD1SchemaInventory(actualObjects);
  const details = [
    ...missing.map((object) => `Missing: ${formatObject(object)}`),
    ...unexpected.map((object) => `Unexpected: ${formatObject(object)}`),
  ];

  assert.equal(details.length, 0, `D1 schema inventory drift detected:\n${details.join("\n")}`);
}

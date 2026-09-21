import assert from "node:assert/strict";

export const D1_SCHEMA_INVENTORY_QUERY = `SELECT type, name, tbl_name
FROM sqlite_schema
WHERE type IN ('table', 'index', 'trigger')
ORDER BY type, name;`;

export const D1_SCHEMA_COLUMN_INVENTORY_QUERIES = [
  "account",
  "company",
  "company_logo",
  "company_name",
  "cv_document",
  "cv_view_breakdown",
  "cv_view_daily",
  "cv_view_hourly",
  "cv_view_salt",
  "cv_view_visitor",
  "cv_view_visitor_hour",
  "legal_acceptance",
  "public_cv",
  "school",
  "school_name",
  "session",
  "user",
  "verification",
].map((table) => ({
  query: `SELECT '${table}' AS table_name, name AS column_name FROM pragma_table_info('${table}');`,
  table,
}));

export const EXPECTED_D1_SCHEMA_INVENTORY = [
  { type: "index", name: "account_provider_id_account_id_idx", table: "account" },
  { type: "index", name: "account_user_id_idx", table: "account" },
  { type: "index", name: "company_name_company_id_locale_idx", table: "company_name" },
  { type: "index", name: "company_name_normalized_name_idx", table: "company_name" },
  { type: "index", name: "company_name_primary_locale_idx", table: "company_name" },
  { type: "index", name: "company_normalized_domain_idx", table: "company" },
  { type: "index", name: "cv_view_breakdown_bucket_idx", table: "cv_view_breakdown" },
  { type: "index", name: "cv_view_hourly_hour_idx", table: "cv_view_hourly" },
  { type: "index", name: "cv_view_visitor_day_idx", table: "cv_view_visitor" },
  {
    type: "index",
    name: "cv_view_visitor_hour_hour_idx",
    table: "cv_view_visitor_hour",
  },
  {
    type: "index",
    name: "legal_acceptance_user_terms_version_idx",
    table: "legal_acceptance",
  },
  {
    type: "index",
    name: "public_cv_discoverable_updated_at_idx",
    table: "public_cv",
  },
  {
    type: "index",
    name: "public_cv_discoverable_user_id_idx",
    table: "public_cv",
  },
  {
    type: "index",
    name: "public_cv_share_token_idx",
    table: "public_cv",
  },
  { type: "index", name: "school_name_normalized_name_idx", table: "school_name" },
  { type: "index", name: "school_name_primary_locale_idx", table: "school_name" },
  { type: "index", name: "school_name_school_id_locale_idx", table: "school_name" },
  { type: "index", name: "school_normalized_domain_idx", table: "school" },
  { type: "index", name: "session_token_unique", table: "session" },
  { type: "index", name: "session_user_id_idx", table: "session" },
  { type: "index", name: "user_email_unique", table: "user" },
  { type: "index", name: "user_username_unique", table: "user" },
  { type: "index", name: "verification_expires_at_idx", table: "verification" },
  {
    type: "index",
    name: "verification_identifier_created_at_idx",
    table: "verification",
  },
  { type: "table", name: "account", table: "account" },
  { type: "table", name: "company", table: "company" },
  { type: "table", name: "company_logo", table: "company_logo" },
  { type: "table", name: "company_name", table: "company_name" },
  { type: "table", name: "cv_document", table: "cv_document" },
  { type: "table", name: "cv_view_breakdown", table: "cv_view_breakdown" },
  { type: "table", name: "cv_view_daily", table: "cv_view_daily" },
  { type: "table", name: "cv_view_hourly", table: "cv_view_hourly" },
  { type: "table", name: "cv_view_salt", table: "cv_view_salt" },
  { type: "table", name: "cv_view_visitor", table: "cv_view_visitor" },
  { type: "table", name: "cv_view_visitor_hour", table: "cv_view_visitor_hour" },
  { type: "table", name: "legal_acceptance", table: "legal_acceptance" },
  { type: "table", name: "public_cv", table: "public_cv" },
  { type: "table", name: "school", table: "school" },
  { type: "table", name: "school_name", table: "school_name" },
  { type: "table", name: "session", table: "session" },
  { type: "table", name: "user", table: "user" },
  { type: "table", name: "verification", table: "verification" },
];

const EXPECTED_COLUMNS_BY_TABLE = {
  account: [
    "id",
    "account_id",
    "provider_id",
    "user_id",
    "access_token",
    "refresh_token",
    "id_token",
    "access_token_expires_at",
    "refresh_token_expires_at",
    "scope",
    "created_at",
    "updated_at",
  ],
  company: [
    "id",
    "home_country_code",
    "website_url",
    "normalized_domain",
    "search_priority",
    "status",
    "source_type",
    "source_reference",
    "created_at",
    "updated_at",
  ],
  company_logo: [
    "company_id",
    "asset_url",
    "mime_type",
    "checksum",
    "source_url",
    "source_repository",
    "source_version",
    "license_type",
    "license_url",
    "guidelines_url",
    "reviewed_at",
    "next_review_at",
  ],
  company_name: ["company_id", "locale", "name", "normalized_name", "kind", "is_primary"],
  cv_document: ["user_id", "payload", "version"],
  cv_view_breakdown: ["user_id", "bucket", "dimension", "value", "views"],
  cv_view_daily: ["user_id", "day", "views", "uniques"],
  cv_view_hourly: ["user_id", "hour", "views", "uniques"],
  cv_view_salt: ["day", "salt"],
  cv_view_visitor: ["user_id", "day", "visitor_hash"],
  cv_view_visitor_hour: ["user_id", "hour", "visitor_hash"],
  legal_acceptance: [
    "id",
    "user_id",
    "terms_version",
    "privacy_version",
    "accepted_at",
    "locale",
    "age_14_confirmed",
  ],
  public_cv: [
    "user_id",
    "payload",
    "version",
    "discoverable",
    "display_name",
    "headline",
    "location",
    "public_url_enabled",
    "share_token",
    "updated_at",
  ],
  school: [
    "id",
    "home_country_code",
    "website_url",
    "normalized_domain",
    "school_type",
    "search_priority",
    "status",
    "source_type",
    "source_reference",
    "created_at",
    "updated_at",
  ],
  school_name: ["school_id", "locale", "name", "normalized_name", "kind", "is_primary"],
  session: [
    "id",
    "expires_at",
    "token",
    "created_at",
    "updated_at",
    "ip_address",
    "user_agent",
    "user_id",
  ],
  user: [
    "id",
    "name",
    "email",
    "email_verified",
    "image",
    "username",
    "preferred_locale",
    "created_at",
    "updated_at",
  ],
  verification: ["id", "identifier", "value", "expires_at", "created_at", "updated_at"],
};

export const EXPECTED_D1_SCHEMA_COLUMNS = Object.entries(EXPECTED_COLUMNS_BY_TABLE).flatMap(
  ([table, columns]) => columns.map((column) => ({ column, table })),
);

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

function columnKey({ column, column_name: columnName, table, table_name: tableName }) {
  return `${table ?? tableName}:${column ?? columnName}`;
}

export function compareD1SchemaColumns(actualColumns) {
  const expectedKeys = new Set(EXPECTED_D1_SCHEMA_COLUMNS.map(columnKey));
  const applicationTables = new Set(Object.keys(EXPECTED_COLUMNS_BY_TABLE));
  const actual = actualColumns
    .map(({ column, column_name: columnName, table, table_name: tableName }) => ({
      column: column ?? columnName,
      table: table ?? tableName,
    }))
    .filter(({ table }) => applicationTables.has(table));
  const actualKeys = new Set(actual.map(columnKey));

  return {
    missing: EXPECTED_D1_SCHEMA_COLUMNS.filter((column) => !actualKeys.has(columnKey(column))),
    unexpected: actual.filter((column) => !expectedKeys.has(columnKey(column))),
  };
}

export function assertD1SchemaColumns(actualColumns) {
  const { missing, unexpected } = compareD1SchemaColumns(actualColumns);
  const details = [
    ...missing.map(({ column, table }) => `Missing: column ${table}.${column}`),
    ...unexpected.map(({ column, table }) => `Unexpected: column ${table}.${column}`),
  ];

  assert.equal(details.length, 0, `D1 schema column drift detected:\n${details.join("\n")}`);
}

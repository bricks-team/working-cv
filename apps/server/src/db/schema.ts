import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const user = sqliteTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
    image: text("image"),
    username: text("username").unique(),
    deletionRequestedAt: integer("deletion_requested_at", { mode: "timestamp" }),
    preferredLocale: text("preferred_locale").notNull().default("auto"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    check(
      "user_preferred_locale_check",
      sql`${table.preferredLocale} IN ('auto', 'en', 'ko', 'ja', 'zh-Hans', 'zh-Hant')`,
    ),
  ],
);

export const avatarObject = sqliteTable(
  "avatar_object",
  {
    objectKey: text("object_key").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    avatarUrl: text("avatar_url").notNull().unique(),
    state: text("state", { enum: ["uploading", "ready", "deleting"] }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index("avatar_object_user_id_idx").on(table.userId),
    index("avatar_object_state_updated_at_idx").on(table.state, table.updatedAt),
    check("avatar_object_state_check", sql`${table.state} IN ('uploading', 'ready', 'deleting')`),
  ],
);

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: integer("access_token_expires_at", {
      mode: "timestamp",
    }),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", {
      mode: "timestamp",
    }),
    scope: text("scope"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index("account_provider_id_account_id_idx").on(table.providerId, table.accountId),
    index("account_user_id_idx").on(table.userId),
  ],
);

export const verification = sqliteTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }),
    updatedAt: integer("updated_at", { mode: "timestamp" }),
  },
  (table) => [
    index("verification_expires_at_idx").on(table.expiresAt),
    index("verification_identifier_created_at_idx").on(table.identifier, table.createdAt),
  ],
);

export const cvImage = sqliteTable(
  "cv_image",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    imageId: text("image_id").notNull(),
    objectKey: text("object_key").notNull(),
    state: text("state", { enum: ["uploading", "ready", "checking", "deleting"] }).notNull(),
    operationId: text("operation_id").notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    deleteRequestedAt: integer("delete_requested_at", { mode: "timestamp" }),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.imageId] }),
    uniqueIndex("cv_image_object_key_idx").on(table.objectKey),
    index("cv_image_state_updated_at_idx").on(table.state, table.updatedAt),
    check(
      "cv_image_state_check",
      sql`${table.state} IN ('uploading', 'ready', 'checking', 'deleting')`,
    ),
  ],
);

export const cvDocument = sqliteTable(
  "cv_document",
  {
    userId: text("user_id")
      .notNull()
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    payload: text("payload").notNull(),
    version: integer("version").notNull(),
    revision: integer("revision").notNull().default(1),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`0`),
  },
  (table) => [
    check(
      "cv_document_encrypted_payload_check",
      sql`json_valid(${table.payload})
        AND json_type(${table.payload}, '$.version') = 'integer'
        AND json_extract(${table.payload}, '$.version') = 1
        AND json_type(${table.payload}, '$.keyId') = 'text'
        AND length(json_extract(${table.payload}, '$.keyId')) BETWEEN 1 AND 32
        AND json_extract(${table.payload}, '$.keyId') NOT GLOB '*[^A-Za-z0-9_-]*'
        AND json_type(${table.payload}, '$.nonce') = 'text'
        AND length(json_extract(${table.payload}, '$.nonce')) = 16
        AND json_extract(${table.payload}, '$.nonce') NOT GLOB '*[^A-Za-z0-9_-]*'
        AND json_type(${table.payload}, '$.ciphertext') = 'text'
        AND length(json_extract(${table.payload}, '$.ciphertext')) >= 22
        AND json_extract(${table.payload}, '$.ciphertext') NOT GLOB '*[^A-Za-z0-9_-]*'`,
    ),
    check("cv_document_version_check", sql`${table.version} = 1`),
  ],
);

export const cvDocumentRevision = sqliteTable(
  "cv_document_revision",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    revision: integer("revision").notNull(),
    payload: text("payload").notNull(),
    version: integer("version").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    source: text("source").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.revision] }),
    check("cv_document_revision_version_check", sql`${table.version} = 1`),
  ],
);

export const cvVariant = sqliteTable(
  "cv_variant",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    locale: text("locale").notNull(),
    payload: text("payload").notNull(),
    version: integer("version").notNull(),
    pdfOptions: text("pdf_options"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index("cv_variant_user_id_idx").on(table.userId),
    check("cv_variant_version_check", sql`${table.version} = 1`),
  ],
);

export const publicCv = sqliteTable(
  "public_cv",
  {
    userId: text("user_id")
      .notNull()
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    payload: text("payload").notNull(),
    version: integer("version").notNull(),
    discoverable: integer("discoverable", { mode: "boolean" }).notNull().default(false),
    /** When off, the snapshot is reachable only through the share link. */
    publicUrlEnabled: integer("public_url_enabled", { mode: "boolean" }).notNull().default(true),
    /** Unguessable slug that addresses the snapshot without exposing the username. */
    shareToken: text("share_token"),
    displayName: text("display_name"),
    headline: text("headline"),
    location: text("location"),
    documentRevision: integer("document_revision").notNull().default(1),
    /** Last time the snapshot was written, used to order the Explore listing. */
    updatedAt: integer("updated_at", { mode: "timestamp" }),
  },
  (table) => [
    index("public_cv_discoverable_user_id_idx").on(table.discoverable, table.userId),
    index("public_cv_discoverable_updated_at_idx").on(table.discoverable, table.updatedAt),
    uniqueIndex("public_cv_share_token_idx").on(table.shareToken),
  ],
);

/** One aggregate row per profile per day. Raw view events are never stored. */
export const cvViewDaily = sqliteTable(
  "cv_view_daily",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    day: text("day").notNull(),
    views: integer("views").notNull().default(0),
    uniques: integer("uniques").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.userId, table.day] })],
);

/**
 * One aggregate row per profile per UTC hour, kept only for the last few days
 * so the rolling recent window can be read without storing raw view events.
 */
export const cvViewHourly = sqliteTable(
  "cv_view_hourly",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    hour: text("hour").notNull(),
    views: integer("views").notNull().default(0),
    uniques: integer("uniques").notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.hour] }),
    index("cv_view_hourly_hour_idx").on(table.hour),
  ],
);

/**
 * Same-day de-duplication keys. Holds a salted hash whose salt is deleted once
 * the day rolls over, and rows are pruned shortly after.
 */
export const cvViewVisitor = sqliteTable(
  "cv_view_visitor",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    day: text("day").notNull(),
    visitorHash: text("visitor_hash").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.day, table.visitorHash] }),
    index("cv_view_visitor_day_idx").on(table.day),
  ],
);

/**
 * The same keys bucketed by hour. Per-hour rows keep the rolling window honest:
 * an hourly count means distinct visitors within that hour, and the window
 * total is counted across the rows instead of summing buckets.
 */
export const cvViewVisitorHour = sqliteTable(
  "cv_view_visitor_hour",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    hour: text("hour").notNull(),
    visitorHash: text("visitor_hash").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.hour, table.visitorHash] }),
    index("cv_view_visitor_hour_hour_idx").on(table.hour),
  ],
);

/**
 * One random salt per UTC day. The salt is generated on first use and deleted
 * with the visitor rows it protects, so a past hash cannot be recomputed from
 * an IP address even by someone holding every other secret.
 */
export const cvViewSalt = sqliteTable("cv_view_salt", {
  day: text("day").primaryKey(),
  salt: text("salt").notNull(),
});

export const legalAcceptance = sqliteTable(
  "legal_acceptance",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    termsVersion: text("terms_version").notNull(),
    privacyVersion: text("privacy_version").notNull(),
    acceptedAt: integer("accepted_at", { mode: "timestamp" }).notNull(),
    locale: text("locale").notNull(),
    age14Confirmed: integer("age_14_confirmed", { mode: "boolean" }).notNull(),
  },
  (table) => [
    uniqueIndex("legal_acceptance_user_terms_version_idx").on(table.userId, table.termsVersion),
    check("legal_acceptance_age_14_confirmed_check", sql`${table.age14Confirmed} = 1`),
  ],
);

export const company = sqliteTable(
  "company",
  {
    id: text("id").primaryKey(),
    homeCountryCode: text("home_country_code").notNull(),
    websiteUrl: text("website_url").notNull(),
    normalizedDomain: text("normalized_domain").notNull(),
    searchPriority: integer("search_priority").notNull().default(0),
    status: text("status").notNull(),
    sourceType: text("source_type").notNull(),
    sourceReference: text("source_reference").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("company_normalized_domain_idx").on(table.normalizedDomain),
    check("company_home_country_code_check", sql`length(${table.homeCountryCode}) = 2`),
    check("company_website_url_check", sql`length(${table.websiteUrl}) > 0`),
    check("company_normalized_domain_check", sql`length(${table.normalizedDomain}) > 0`),
    check("company_search_priority_check", sql`${table.searchPriority} BETWEEN 0 AND 1000`),
    check("company_status_check", sql`${table.status} IN ('active', 'merged', 'hidden')`),
    check("company_source_type_check", sql`${table.sourceType} IN ('official-site', 'open-dart')`),
  ],
);

export const companyName = sqliteTable(
  "company_name",
  {
    companyId: text("company_id")
      .notNull()
      .references(() => company.id, { onDelete: "cascade" }),
    locale: text("locale").notNull(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    kind: text("kind").notNull(),
    isPrimary: integer("is_primary", { mode: "boolean" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.companyId, table.locale, table.normalizedName] }),
    index("company_name_normalized_name_idx").on(table.normalizedName),
    index("company_name_company_id_locale_idx").on(table.companyId, table.locale),
    uniqueIndex("company_name_primary_locale_idx")
      .on(table.companyId, table.locale)
      .where(sql`${table.isPrimary} = 1`),
    check(
      "company_name_locale_check",
      sql`${table.locale} IN ('en', 'ko', 'ja', 'zh-Hans', 'zh-Hant')`,
    ),
    check("company_name_kind_check", sql`${table.kind} IN ('primary', 'alias', 'former', 'legal')`),
    check(
      "company_name_value_check",
      sql`length(${table.name}) > 0 AND length(${table.normalizedName}) > 0`,
    ),
    check("company_name_primary_check", sql`${table.isPrimary} IN (0, 1)`),
  ],
);

export const companyLogo = sqliteTable(
  "company_logo",
  {
    companyId: text("company_id")
      .notNull()
      .primaryKey()
      .references(() => company.id, { onDelete: "cascade" }),
    assetUrl: text("asset_url").notNull(),
    mimeType: text("mime_type").notNull(),
    checksum: text("checksum").notNull(),
    sourceUrl: text("source_url").notNull(),
    sourceRepository: text("source_repository").notNull(),
    sourceVersion: text("source_version").notNull(),
    licenseType: text("license_type").notNull(),
    licenseUrl: text("license_url").notNull(),
    guidelinesUrl: text("guidelines_url").notNull(),
    reviewedAt: integer("reviewed_at", { mode: "timestamp" }).notNull(),
    nextReviewAt: integer("next_review_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    check("company_logo_mime_type_check", sql`${table.mimeType} = 'image/svg+xml'`),
    check(
      "company_logo_required_metadata_check",
      sql`length(${table.assetUrl}) > 0 AND length(${table.checksum}) > 0 AND length(${table.sourceUrl}) > 0 AND length(${table.sourceRepository}) > 0 AND length(${table.sourceVersion}) > 0 AND length(${table.licenseType}) > 0 AND length(${table.licenseUrl}) > 0 AND length(${table.guidelinesUrl}) > 0`,
    ),
    check("company_logo_review_window_check", sql`${table.nextReviewAt} > ${table.reviewedAt}`),
  ],
);

export const school = sqliteTable(
  "school",
  {
    id: text("id").primaryKey(),
    homeCountryCode: text("home_country_code").notNull(),
    websiteUrl: text("website_url").notNull(),
    normalizedDomain: text("normalized_domain").notNull(),
    schoolType: text("school_type").notNull(),
    searchPriority: integer("search_priority").notNull().default(0),
    status: text("status").notNull(),
    sourceType: text("source_type").notNull(),
    sourceReference: text("source_reference").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("school_normalized_domain_idx").on(table.normalizedDomain),
    check("school_home_country_code_check", sql`length(${table.homeCountryCode}) = 2`),
    check("school_website_url_check", sql`length(${table.websiteUrl}) > 0`),
    check("school_normalized_domain_check", sql`length(${table.normalizedDomain}) > 0`),
    check("school_search_priority_check", sql`${table.searchPriority} BETWEEN 0 AND 1000`),
    check(
      "school_type_check",
      sql`${table.schoolType} IN ('university', 'college', 'high-school', 'vocational', 'other')`,
    ),
    check("school_status_check", sql`${table.status} IN ('active', 'merged', 'hidden')`),
    check("school_source_type_check", sql`${table.sourceType} IN ('official-site', 'academyinfo')`),
    check("school_source_reference_check", sql`length(${table.sourceReference}) > 0`),
  ],
);

export const schoolName = sqliteTable(
  "school_name",
  {
    schoolId: text("school_id")
      .notNull()
      .references(() => school.id, { onDelete: "cascade" }),
    locale: text("locale").notNull(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    kind: text("kind").notNull(),
    isPrimary: integer("is_primary", { mode: "boolean" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.schoolId, table.locale, table.normalizedName] }),
    index("school_name_normalized_name_idx").on(table.normalizedName),
    index("school_name_school_id_locale_idx").on(table.schoolId, table.locale),
    uniqueIndex("school_name_primary_locale_idx")
      .on(table.schoolId, table.locale)
      .where(sql`${table.isPrimary} = 1`),
    check(
      "school_name_locale_check",
      sql`${table.locale} IN ('en', 'ko', 'ja', 'zh-Hans', 'zh-Hant')`,
    ),
    check("school_name_kind_check", sql`${table.kind} IN ('primary', 'alias', 'former', 'legal')`),
    check(
      "school_name_value_check",
      sql`length(${table.name}) > 0 AND length(${table.normalizedName}) > 0`,
    ),
    check("school_name_primary_check", sql`${table.isPrimary} IN (0, 1)`),
  ],
);

export const cvViewBreakdown = sqliteTable(
  "cv_view_breakdown",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bucket: text("bucket").notNull(),
    dimension: text("dimension", { enum: ["source", "device", "browser"] }).notNull(),
    value: text("value").notNull(),
    views: integer("views").notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.bucket, table.dimension, table.value] }),
    index("cv_view_breakdown_bucket_idx").on(table.bucket),
  ],
);

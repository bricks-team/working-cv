import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  username: text("username").unique(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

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

export const encryptedCvDocument = sqliteTable("encrypted_cv_document", {
  userId: text("user_id")
    .notNull()
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  algorithm: text("algorithm").notNull(),
  ciphertext: text("ciphertext").notNull(),
  nonce: text("nonce").notNull(),
  schemaVersion: integer("schema_version").notNull(),
  version: integer("version").notNull(),
});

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
    displayName: text("display_name"),
    headline: text("headline"),
    location: text("location"),
  },
  (table) => [index("public_cv_discoverable_user_id_idx").on(table.discoverable, table.userId)],
);

export const accountRecoveryKey = sqliteTable("account_recovery_key", {
  userId: text("user_id")
    .notNull()
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  algorithm: text("algorithm").notNull(),
  ciphertext: text("ciphertext").notNull(),
  nonce: text("nonce").notNull(),
  version: integer("version").notNull(),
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

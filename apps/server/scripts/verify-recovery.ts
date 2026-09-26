import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { createCvDocumentCipher } from "../src/cv-document-crypto";
import { assertD1Schema, readD1Schema } from "./lib/d1-schema-inventory.mjs";
import {
  assertStandaloneDatabase,
  readRecoveryAsset,
  requiredArgument,
} from "./lib/recovery-files";
import {
  deletionLedgerSchema,
  recoveryManifestSchema,
  sha256,
  verifyRecoveryData,
} from "./lib/recovery-verification";

const databasePath = requiredArgument("--database");
await assertStandaloneDatabase(databasePath);
const assetDirectory = requiredArgument("--assets");
const manifest = recoveryManifestSchema.parse(
  JSON.parse(await readFile(requiredArgument("--manifest"), "utf8")),
);
const deletionLedger = deletionLedgerSchema.parse(
  JSON.parse(await readFile(requiredArgument("--deleted-users"), "utf8")),
);
if (sha256(await readFile(databasePath)) !== manifest.databaseSha256) {
  throw new Error("Restored database checksum does not match the recovery manifest");
}
const cipher = await createCvDocumentCipher({
  activeKeyId: process.env.CV_DOCUMENT_ACTIVE_KEY_ID ?? "",
  keys: Object.fromEntries(
    Array.from({ length: 8 }, (_, index) => [
      `v${index + 1}`,
      process.env[`CV_DOCUMENT_KEY_V${index + 1}`],
    ]),
  ),
});
const database = new DatabaseSync(databasePath, { readOnly: true });
try {
  assertD1Schema(readD1Schema((sql: string) => database.prepare(sql).all()));
  if (database.prepare("PRAGMA integrity_check").get()?.integrity_check !== "ok")
    throw new Error("Restored database failed integrity validation");
  if (database.prepare("PRAGMA foreign_key_check").all().length)
    throw new Error("Restored database has broken foreign keys");
  const documents = ["cv_document", "cv_document_revision", "cv_variant"].flatMap((table) =>
    database.prepare(`SELECT user_id AS userId, payload, version FROM ${table}`).all(),
  ) as Array<{ userId: string; payload: string; version: number }>;
  const users = database
    .prepare("SELECT id, image, deletion_requested_at AS deletionRequestedAt FROM user")
    .all() as Array<{ id: string; image: string | null; deletionRequestedAt: number | null }>;
  const publicDocuments = database
    .prepare("SELECT user_id AS userId, payload FROM public_cv")
    .all() as Array<{ userId: string; payload: string }>;
  const result = await verifyRecoveryData({
    assets: (key) => readRecoveryAsset(assetDirectory, key),
    cipher,
    deletionLedger,
    documents,
    manifest,
    publicDocuments,
    users,
  });
  console.log(JSON.stringify({ status: "verified", ...result }));
} finally {
  database.close();
}

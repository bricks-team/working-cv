import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  createCvDocumentCipher,
  encryptedCvDocumentKeyId,
  parseCvDocumentKeyring,
} from "../src/cv-document-crypto";

interface StoredDocument {
  payload: string;
  user_id: string;
  version: number;
}

const BATCH_SIZE = 10;

const serverRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const remote = process.argv.includes("--remote");
const local = process.argv.includes("--local");

if (remote === local) throw new Error("Choose exactly one D1 target with --local or --remote");

const persistToIndex = process.argv.indexOf("--persist-to");
const persistTo = persistToIndex === -1 ? undefined : process.argv[persistToIndex + 1];
if (remote && persistTo) throw new Error("--persist-to is only valid with --local");
if (persistToIndex !== -1 && !persistTo) throw new Error("--persist-to requires a directory");

const keyringValue = {
  activeKeyId: process.env.CV_DOCUMENT_ACTIVE_KEY_ID ?? "",
  keys: {
    v1: process.env.CV_DOCUMENT_KEY_V1,
    v2: process.env.CV_DOCUMENT_KEY_V2,
    v3: process.env.CV_DOCUMENT_KEY_V3,
    v4: process.env.CV_DOCUMENT_KEY_V4,
    v5: process.env.CV_DOCUMENT_KEY_V5,
    v6: process.env.CV_DOCUMENT_KEY_V6,
    v7: process.env.CV_DOCUMENT_KEY_V7,
    v8: process.env.CV_DOCUMENT_KEY_V8,
  },
};
const { activeKeyId } = parseCvDocumentKeyring(keyringValue);
const cipher = await createCvDocumentCipher(keyringValue);

const childEnv = { ...process.env };
delete childEnv.CV_DOCUMENT_ACTIVE_KEY_ID;
for (let version = 1; version <= 8; version += 1) {
  delete childEnv[`CV_DOCUMENT_KEY_V${version}`];
}

function execute(query: string): StoredDocument[] {
  const args = [
    "wrangler",
    "d1",
    "execute",
    "working-cv-db",
    remote ? "--remote" : "--local",
    "--command",
    query,
    "--json",
  ];
  if (persistTo) args.push("--persist-to", persistTo);
  const output = execFileSync("yarn", args, {
    cwd: serverRoot,
    encoding: "utf8",
    env: childEnv,
    stdio: ["ignore", "pipe", "inherit"],
  });
  const results = JSON.parse(output) as Array<{ results?: StoredDocument[]; success: boolean }>;
  if (!Array.isArray(results) || results.some((result) => !result.success)) {
    throw new Error("D1 document encryption query failed");
  }
  return results.flatMap((result) => result.results ?? []);
}

function sqlString(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

function assertPlainDocument(payload: string): void {
  const value: unknown = JSON.parse(payload);
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Refusing to encrypt an invalid CV document");
  }
}

let encrypted = 0;
let rotated = 0;
let verified = 0;

async function encryptBatch(afterUserId: string): Promise<void> {
  const documents = execute(
    `SELECT user_id, payload, version FROM cv_document WHERE user_id > ${sqlString(afterUserId)} ORDER BY user_id LIMIT ${BATCH_SIZE};`,
  );
  if (documents.length === 0) return;

  const updates = await Promise.all(
    documents.map(async (document) => {
      const storedKeyId = encryptedCvDocumentKeyId(document.payload);
      let plaintext = document.payload;
      if (storedKeyId) {
        plaintext = await cipher.decrypt(document.payload, document.user_id, document.version);
        if (storedKeyId === activeKeyId) return null;
        rotated += 1;
      } else {
        assertPlainDocument(plaintext);
        encrypted += 1;
      }

      return {
        currentPayloadCondition: storedKeyId
          ? `json_extract(payload, '$.keyId') = ${sqlString(storedKeyId)}`
          : "json_extract(payload, '$.ciphertext') IS NULL",
        document,
        storedPayload: await cipher.encrypt(plaintext, document.user_id, document.version),
      };
    }),
  );

  for (const update of updates) {
    if (!update) continue;
    execute(
      `UPDATE cv_document SET payload = ${sqlString(update.storedPayload)} WHERE user_id = ${sqlString(update.document.user_id)} AND version = ${update.document.version} AND ${update.currentPayloadCondition};`,
    );
  }
  await encryptBatch(documents[documents.length - 1]?.user_id ?? afterUserId);
}

async function verifyBatch(afterUserId: string): Promise<void> {
  const documents = execute(
    `SELECT user_id, payload, version FROM cv_document WHERE user_id > ${sqlString(afterUserId)} ORDER BY user_id LIMIT ${BATCH_SIZE};`,
  );
  if (documents.length === 0) return;
  await Promise.all(
    documents.map(async (document) => {
      if (!encryptedCvDocumentKeyId(document.payload)) {
        throw new Error("A private CV document remains unencrypted");
      }
      await cipher.decrypt(document.payload, document.user_id, document.version);
    }),
  );
  verified += documents.length;
  await verifyBatch(documents[documents.length - 1]?.user_id ?? afterUserId);
}

await encryptBatch("");
await verifyBatch("");

console.log(
  `Verified ${verified} encrypted private CV documents (${encrypted} encrypted, ${rotated} rotated).`,
);

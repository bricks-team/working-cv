import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  createCvDocumentCipher,
  encryptedCvDocumentKeyId,
  parseCvDocumentKeyring,
} from "../src/cv-document-crypto";
import {
  rotateCvDocuments,
  rotationCompareAndSwapQuery,
  rotationCompareAndSwapSql,
  rotationTargets,
  sqlString,
  type RotationDocument,
} from "./lib/rotate-cv-documents";
import { forEachBatch } from "./lib/for-each-batch";
import { MEDIA_JOURNAL_PREFIX, verifyMediaJournalKeys } from "./lib/verify-media-journal-keys";
import { createRemoteD1Query } from "./lib/remote-d1-query";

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
const remoteQuery = remote ? await createRemoteD1Query({ serverRoot, env: childEnv }) : undefined;

function executeLocal(query: string): RotationDocument[] {
  const directory = mkdtempSync(resolve(tmpdir(), "working-cv-rotation-"));
  const queryPath = resolve(directory, "query.sql");
  writeFileSync(queryPath, query, { mode: 0o600 });
  const args = [
    "wrangler",
    "d1",
    "execute",
    "working-cv-db",
    "--local",
    "--file",
    queryPath,
    "--json",
  ];
  if (persistTo) args.push("--persist-to", persistTo);
  let output: string;
  try {
    output = execFileSync("bun", ["--no-env-file", "--silent", "run", ...args], {
      cwd: serverRoot,
      encoding: "utf8",
      env: childEnv,
      maxBuffer: 32 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    throw new Error("D1 document rotation command failed; retain previous keys and retry");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
  const results = JSON.parse(output) as Array<{ results?: RotationDocument[]; success: boolean }>;
  if (!Array.isArray(results) || results.some((result) => !result.success)) {
    throw new Error("D1 document encryption query failed");
  }
  return results.flatMap((result) => result.results ?? []);
}

await forEachBatch(rotationTargets, async (target) => {
  const { table, identity } = target;
  const select = `SELECT ${identity} AS id, user_id AS userId, payload, version FROM ${table}`;
  const result = await rotateCvDocuments({
    activeKeyId,
    cipher,
    keyId: encryptedCvDocumentKeyId,
    list: async (afterId) =>
      remoteQuery
        ? ((await remoteQuery(`${select} WHERE ${identity} > ? ORDER BY ${identity} LIMIT ?;`, [
            afterId,
            BATCH_SIZE,
          ])) as RotationDocument[])
        : executeLocal(
            `${select} WHERE ${identity} > ${sqlString(afterId)} ORDER BY ${identity} LIMIT ${BATCH_SIZE};`,
          ),
    load: async (id) => {
      const rows = remoteQuery
        ? ((await remoteQuery(`${select} WHERE ${identity} = ?;`, [id])) as RotationDocument[])
        : executeLocal(`${select} WHERE ${identity} = ${sqlString(id)};`);
      return rows[0] ?? null;
    },
    compareAndSwap: async (document, payload) => {
      if (!remoteQuery)
        return executeLocal(rotationCompareAndSwapSql(target, document, payload)).length === 1;
      const query = rotationCompareAndSwapQuery(target, document, payload);
      return (await remoteQuery(query.sql, query.params)).length === 1;
    },
  });
  console.log(
    `${table}: verified ${result.verified} active-key documents (${result.rotated} rotated, ${result.conflicts} conflicts retried).`,
  );
});

function executeKv(args: string[]) {
  const command = [
    "wrangler",
    "kv",
    "key",
    ...args,
    "--binding",
    "OAUTH_KV",
    remote ? "--remote" : "--local",
  ];
  if (persistTo) command.push("--persist-to", persistTo);
  try {
    return execFileSync("bun", ["--no-env-file", "--silent", "run", ...command], {
      cwd: serverRoot,
      encoding: "utf8",
      env: childEnv,
      maxBuffer: 16 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    throw new Error("Media cleanup key verification failed; retain previous keys and retry");
  }
}
const journalKeys: unknown = JSON.parse(executeKv(["list", "--prefix", MEDIA_JOURNAL_PREFIX]));
if (
  !Array.isArray(journalKeys) ||
  !journalKeys.every(
    (entry) =>
      entry &&
      typeof entry === "object" &&
      "name" in entry &&
      typeof entry.name === "string" &&
      entry.name.startsWith(MEDIA_JOURNAL_PREFIX),
  )
) {
  throw new Error("Invalid media cleanup journal inventory; retain previous keys");
}
const verified = await verifyMediaJournalKeys({
  activeKeyId,
  cipher,
  entries: journalKeys.map(({ name }: { name: string }) => ({
    name,
    payload: executeKv(["get", name, "--text"]).trim(),
  })),
});
console.log(`Media cleanup: verified ${verified} active-key journal entries.`);

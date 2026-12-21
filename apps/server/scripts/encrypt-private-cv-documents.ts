import { execFileSync } from "node:child_process";
import { devNull } from "node:os";
import { resolve } from "node:path";
import { getPlatformProxy } from "wrangler";
import { z } from "zod";
import { createCvDocumentCipher, encryptedCvDocumentKeyId } from "../src/cv/document-crypto";
import {
  rotateCvDocuments,
  rotationTargets,
  type RotationDocument,
} from "./lib/rotate-cv-documents";
import { forEachBatch } from "./lib/for-each-batch";
import { MEDIA_JOURNAL_PREFIX, verifyMediaJournalKeys } from "./lib/verify-media-journal-keys";
import { createRemoteD1Query, readD1Target } from "./lib/remote-d1-query";

const serverRoot = resolve(import.meta.dirname, "..");
const { remote, persistTo } = readD1Target();
const activeKeyId = process.env.CV_DOCUMENT_ACTIVE_KEY_ID ?? "";
const cipher = await createCvDocumentCipher({
  activeKeyId,
  keys: Object.fromEntries(
    Array.from({ length: 8 }, (_, index) => [
      `v${index + 1}`,
      process.env[`CV_DOCUMENT_KEY_V${index + 1}`],
    ]),
  ),
});
delete process.env.CV_DOCUMENT_ACTIVE_KEY_ID;
for (let version = 1; version <= 8; version += 1) {
  delete process.env[`CV_DOCUMENT_KEY_V${version}`];
}

function executeRemoteKv(args: string[]) {
  try {
    return execFileSync(
      "bun",
      [
        "--no-env-file",
        "--silent",
        "run",
        "wrangler",
        "kv",
        "key",
        ...args,
        "--binding",
        "OAUTH_KV",
        "--remote",
      ],
      {
        cwd: serverRoot,
        encoding: "utf8",
        maxBuffer: 16 * 1024 * 1024,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
  } catch {
    throw new Error("Media cleanup key verification failed; retain previous keys and retry");
  }
}

const local = remote
  ? undefined
  : await getPlatformProxy<{ DB: D1Database; OAUTH_KV: KVNamespace }>({
      configPath: resolve(serverRoot, "wrangler.jsonc"),
      envFiles: [devNull],
      persist: { path: resolve(serverRoot, persistTo ?? ".wrangler/state", "v3") },
      remoteBindings: false,
    });
try {
  const query = local
    ? async (sql: string, params: Array<string | number | null>) => {
        const statement = await local.env.DB.prepare(sql)
          .bind(...params)
          .all();
        return statement.results;
      }
    : await createRemoteD1Query({ serverRoot });
  await forEachBatch(rotationTargets, async ({ table, identity }) => {
    const select = `SELECT ${identity} AS id, user_id AS userId, payload, version FROM ${table}`;
    const result = await rotateCvDocuments({
      activeKeyId,
      cipher,
      keyId: encryptedCvDocumentKeyId,
      list: async (afterId) =>
        (await query(`${select} WHERE ${identity} > ? ORDER BY ${identity} LIMIT 10;`, [
          afterId,
        ])) as RotationDocument[],
      load: async (id) => {
        const rows = (await query(`${select} WHERE ${identity} = ?;`, [id])) as RotationDocument[];
        return rows[0] ?? null;
      },
      compareAndSwap: async (document, payload) =>
        (
          await query(
            `UPDATE ${table} SET payload = ? WHERE ${identity} = ? AND version = ? AND payload = ? RETURNING ${identity} AS id;`,
            [payload, document.id, document.version, document.payload],
          )
        ).length === 1,
    });
    console.log(
      `${table}: verified ${result.verified} active-key documents (${result.rotated} rotated, ${result.conflicts} conflicts retried).`,
    );
  });

  async function verifyJournalPage(cursor?: string): Promise<number> {
    const page = local
      ? await local.env.OAUTH_KV.list({ prefix: MEDIA_JOURNAL_PREFIX, cursor })
      : {
          list_complete: true as const,
          keys: z
            .array(z.object({ name: z.string() }))
            .parse(JSON.parse(executeRemoteKv(["list", "--prefix", MEDIA_JOURNAL_PREFIX]))),
        };
    const count = await verifyMediaJournalKeys({
      activeKeyId,
      cipher,
      keys: page.keys,
      read: async (name) =>
        local ? local.env.OAUTH_KV.get(name) : executeRemoteKv(["get", name, "--text"]).trim(),
    });
    if (page.list_complete) return count;
    if (!page.cursor || page.cursor === cursor)
      throw new Error("Media journal cursor did not advance");
    return count + (await verifyJournalPage(page.cursor));
  }
  console.log(`Media cleanup: verified ${await verifyJournalPage()} active-key journal entries.`);
} finally {
  await local?.dispose();
}

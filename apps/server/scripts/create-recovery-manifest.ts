import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  assertStandaloneDatabase,
  readRecoveryAsset,
  requiredArgument,
} from "./lib/recovery-files";
import { forEachBatch } from "./lib/for-each-batch";
import { recoveryManifestSchema, sha256 } from "./lib/recovery-verification";

const databasePath = requiredArgument("--database");
await assertStandaloneDatabase(databasePath);
const assetDirectory = requiredArgument("--assets");
const output = requiredArgument("--output");
const checkpoint = JSON.parse(await readFile(requiredArgument("--checkpoint"), "utf8")) as {
  bookmark?: unknown;
  recordedAt?: unknown;
};
const assets: Array<{ key: string; sha256: string }> = [];
async function inventory(directory: string, prefix = "") {
  await forEachBatch(await readdir(directory, { withFileTypes: true }), async (entry) => {
    const key = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) await inventory(join(directory, entry.name), key);
    else if (entry.isFile())
      assets.push({ key, sha256: sha256(await readRecoveryAsset(assetDirectory, key)) });
    else throw new Error("Recovery archives must contain regular files and directories only");
  });
}
await inventory(assetDirectory);
const database = new DatabaseSync(databasePath, { readOnly: true });
try {
  const requiredKeyIds = [
    ...new Set(
      ["cv_document", "cv_document_revision", "cv_variant"].flatMap((table) =>
        database
          .prepare(`SELECT DISTINCT json_extract(payload, '$.keyId') AS keyId FROM ${table}`)
          .all()
          .map(({ keyId }) => keyId),
      ),
    ),
  ];
  const manifest = recoveryManifestSchema.parse({
    version: 1,
    bookmark: checkpoint.bookmark,
    checkpointAt: checkpoint.recordedAt,
    createdAt: new Date().toISOString(),
    databaseSha256: sha256(await readFile(databasePath)),
    requiredKeyIds,
    assets,
  });
  await writeFile(output, JSON.stringify(manifest, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  console.log(
    `Recovery manifest recorded (${assets.length} assets, ${requiredKeyIds.length} key IDs).`,
  );
} finally {
  database.close();
}

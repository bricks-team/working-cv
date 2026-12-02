import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";
import {
  openRecoveryDatabase,
  listRecoveryAssetKeys,
  readRecoveryAsset,
  recoveryArguments,
} from "./lib/recovery-files";
import { forEachBatch } from "./lib/for-each-batch";
import { recoveryManifestSchema, sha256 } from "./lib/recovery-verification";

const args = recoveryArguments("database", "assets", "output", "checkpoint");
const databasePath = resolve(args.database);
const checkpoint = z
  .object({
    version: z.literal(1),
    database: z.literal("working-cv-db"),
    bookmark: recoveryManifestSchema.shape.bookmark,
    recordedAt: recoveryManifestSchema.shape.checkpointAt,
  })
  .parse(JSON.parse(await readFile(args.checkpoint, "utf8")));
const assets: Array<{ key: string; sha256: string }> = [];
await forEachBatch(await listRecoveryAssetKeys(args.assets), async (key) => {
  assets.push({ key, sha256: sha256(await readRecoveryAsset(args.assets, key)) });
});
const database = await openRecoveryDatabase(databasePath);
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
  await writeFile(args.output, JSON.stringify(manifest, null, 2) + "\n", {
    flag: "wx",
    mode: 0o600,
  });
  console.log(
    `Recovery manifest recorded (${assets.length} assets, ${requiredKeyIds.length} key IDs).`,
  );
} finally {
  database.close();
}

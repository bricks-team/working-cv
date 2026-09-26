import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { test } from "node:test";
import { listRecoveryAssetKeys, readRecoveryAsset } from "./recovery-files";

test("enumerates exact relative recovery files and rejects symlinks and traversal", async () => {
  const directory = await mkdtemp(resolve(tmpdir(), "working-cv-recovery-files-"));
  const assets = resolve(directory, "assets");
  try {
    await mkdir(resolve(assets, "avatars"), { recursive: true });
    await writeFile(resolve(assets, "avatars/owner"), "image");
    await writeFile(resolve(directory, "outside"), "private");
    assert.deepEqual(await listRecoveryAssetKeys(assets), ["avatars/owner"]);
    assert.equal((await readRecoveryAsset(assets, "avatars/owner")).toString(), "image");
    await assert.rejects(readRecoveryAsset(assets, "../outside"), /Invalid recovery asset key/);
    await assert.rejects(readRecoveryAsset(assets, "avatars\\owner"), /Invalid recovery asset key/);
    await symlink(resolve(assets, "avatars/owner"), resolve(assets, "internal-link"));
    await assert.rejects(listRecoveryAssetKeys(assets), /regular files/);
    await assert.rejects(readRecoveryAsset(assets, "internal-link"), /regular files/);
    await rm(resolve(assets, "internal-link"));
    await symlink(directory, resolve(assets, "outside-link"));
    await assert.rejects(listRecoveryAssetKeys(assets), /regular files/);
    await assert.rejects(readRecoveryAsset(assets, "outside-link/outside"), /regular files/);
    await symlink(assets, resolve(directory, "archive-link"));
    await assert.rejects(
      listRecoveryAssetKeys(resolve(directory, "archive-link")),
      /regular directories/,
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

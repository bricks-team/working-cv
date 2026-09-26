import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { test } from "node:test";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { createCvDocumentCipher } from "../../src/cv-document-crypto";
import { sha256, verifyRecoveryData } from "./recovery-verification";
import { createMigrationDatabase } from "./d1-schema-inventory.mjs";

test("rejects unencrypted private documents and unsupported private and public versions during recovery", async () => {
  const cipher = await createCvDocumentCipher({
    activeKeyId: "v1",
    keys: { v1: Buffer.alloc(32, 9).toString("base64url") },
  });
  const payload = JSON.stringify(createEmptyCvDocument());
  const input = {
    authOrigin: "https://api.example.test",
    assets: async () => new Uint8Array(),
    cipher,
    deletionLedger: [],
    documents: [],
    images: [],
    manifest: {
      version: 1 as const,
      bookmark: "bookmark",
      checkpointAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      databaseSha256: "0".repeat(64),
      requiredKeyIds: ["v1"],
      assets: [],
    },
    users: [{ id: "owner", image: null, deletionRequestedAt: null }],
  };
  await assert.rejects(
    verifyRecoveryData({ ...input, documents: [{ userId: "owner", payload, version: 1 }] }),
    { message: "Invalid encrypted CV document" },
  );
  await assert.rejects(
    verifyRecoveryData({
      ...input,
      documents: [
        { userId: "owner", payload: await cipher.encrypt(payload, "owner", 2), version: 2 },
      ],
    }),
    /Unsupported CV document/,
  );
  await assert.rejects(
    verifyRecoveryData({ ...input, publicDocuments: [{ userId: "owner", payload, version: 2 }] }),
    /Unsupported CV document/,
  );
  await assert.rejects(
    verifyRecoveryData({
      ...input,
      publicDocuments: [{ userId: "owner", payload: " ".repeat(1_000_000) + payload, version: 1 }],
    }),
    /Unsupported CV document/,
  );
});

test("rejects orphaned personal R2 assets after their D1 owner has been removed", async () => {
  const bytes = new TextEncoder().encode("personal-image");
  const cipher = await createCvDocumentCipher({
    activeKeyId: "v1",
    keys: { v1: Buffer.alloc(32, 7).toString("base64url") },
  });
  const now = new Date().toISOString();
  const verifyAsset = (key: string) =>
    verifyRecoveryData({
      authOrigin: "https://api.example.test",
      assets: async () => bytes,
      cipher,
      deletionLedger: [
        { userIdHash: sha256(new TextEncoder().encode("deleted-owner")), deletedAt: now },
      ],
      documents: [],
      manifest: {
        version: 1,
        bookmark: "bookmark",
        checkpointAt: now,
        createdAt: now,
        databaseSha256: "0".repeat(64),
        requiredKeyIds: [],
        assets: [{ key, sha256: sha256(bytes) }],
      },
      users: [],
    });
  await assert.rejects(() => verifyAsset("avatars/deleted-owner"), /deleted or missing account/);
  await assert.rejects(
    () => verifyAsset("cv-images/deleted-owner/image.webp"),
    /deleted or missing account/,
  );
  await assert.rejects(() => verifyAsset("avatars/missing-owner"), /deleted or missing account/);
  assert.equal((await verifyAsset("company-logos/example.svg")).assets, 1);
});

test("resolves generation-specific image keys and rejects unfinished or mismatched image registries", async () => {
  const cipher = await createCvDocumentCipher({
    activeKeyId: "v1",
    keys: { v1: Buffer.alloc(32, 7).toString("base64url") },
  });
  const imageId = "11111111-1111-4111-8111-111111111111";
  const objectKey = "cv-images/owner/" + imageId + ".22222222-2222-4222-8222-222222222222.webp";
  const bytes = new TextEncoder().encode("image");
  const document = createEmptyCvDocument();
  document.projects = [
    { id: "p", title: "Project", showInCv: true, images: [{ id: imageId, width: 1, height: 1 }] },
  ];
  document.projectOrder = ["p"];
  const payload = await cipher.encrypt(JSON.stringify(document), "owner", 1);
  const now = new Date().toISOString();
  const input = {
    authOrigin: "https://api.example.test",
    assets: async () => bytes,
    cipher,
    deletionLedger: [],
    documents: [{ userId: "owner", payload, version: 1 }],
    images: [{ userId: "owner", imageId, objectKey, state: "ready" }],
    manifest: {
      version: 1 as const,
      bookmark: "bookmark",
      checkpointAt: now,
      createdAt: now,
      databaseSha256: "0".repeat(64),
      requiredKeyIds: ["v1"],
      assets: [{ key: objectKey, sha256: sha256(bytes) }],
    },
    users: [{ id: "owner", image: null, deletionRequestedAt: null }],
  };
  assert.equal((await verifyRecoveryData(input)).assets, 1);
  await assert.rejects(verifyRecoveryData({ ...input, images: [] }), /no registry entry/);
  await assert.rejects(
    verifyRecoveryData({
      ...input,
      images: input.images.map((image) => ({ ...image, state: "checking" })),
    }),
    /unfinished operation/,
  );
  await assert.rejects(
    verifyRecoveryData({
      ...input,
      images: input.images.map((image) => ({
        ...image,
        objectKey: "cv-images/other/" + imageId + ".webp",
      })),
    }),
    /invalid object key/,
  );
});

test("verifies a restored SQLite, encrypted history and variants, and R2 archive together", async () => {
  const directory = mkdtempSync(resolve(tmpdir(), "working-cv-recovery-"));
  const database = createMigrationDatabase();
  const key = Buffer.alloc(32, 7).toString("base64url");
  const cipher = await createCvDocumentCipher({ activeKeyId: "v1", keys: { v1: key } });
  const imageId = "00000000-0000-4000-8000-000000000001";
  const document = createEmptyCvDocument();
  document.projects = [
    {
      id: "project",
      title: "Restored project",
      showInCv: true,
      images: [{ id: imageId, width: 100, height: 100 }],
    },
  ];
  document.projectOrder = ["project"];
  const plaintext = JSON.stringify(document);
  const ciphertext = await cipher.encrypt(plaintext, "recovery-user", 1);
  const assets = resolve(directory, "assets");
  const sqlite = resolve(directory, "restored.sqlite");
  const manifest = resolve(directory, "manifest.json");
  const checkpoint = resolve(directory, "checkpoint.json");
  const deleted = resolve(directory, "deleted-users.json");
  const env = { ...process.env, CV_DOCUMENT_ACTIVE_KEY_ID: "v1", CV_DOCUMENT_KEY_V1: key };
  const scripts = resolve(import.meta.dirname, "..");
  function verify(extraEnv = env) {
    return execFileSync(
      process.execPath,
      [
        "--import",
        "tsx",
        resolve(scripts, "verify-recovery.ts"),
        "--auth-origin",
        "https://api.example.test",
        "--database",
        sqlite,
        "--assets",
        assets,
        "--manifest",
        manifest,
        "--deleted-users",
        deleted,
      ],
      { env: extraEnv, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
  }
  try {
    database
      .prepare("INSERT INTO user (id, name, email, username) VALUES (?, ?, ?, ?)")
      .run("recovery-user", "Owner", "owner@example.test", "recovery-owner");
    database
      .prepare("INSERT INTO cv_document (user_id, payload, version) VALUES (?, ?, 1)")
      .run("recovery-user", ciphertext);
    database
      .prepare(
        "INSERT INTO cv_document_revision (user_id, revision, payload, version, source) VALUES (?, 1, ?, 1, 'web')",
      )
      .run("recovery-user", ciphertext);
    database
      .prepare(
        "INSERT INTO cv_variant (id, user_id, name, locale, payload, version) VALUES ('variant', ?, 'Variant', 'en', ?, 1)",
      )
      .run("recovery-user", ciphertext);
    database
      .prepare("INSERT INTO public_cv (user_id, payload, version) VALUES (?, ?, 1)")
      .run("recovery-user", plaintext);
    database
      .prepare(
        "INSERT INTO cv_image (user_id, image_id, object_key, state, operation_id) VALUES (?, ?, ?, 'ready', 'restored')",
      )
      .run(
        "recovery-user",
        imageId,
        "cv-images/recovery-user/" + imageId + ".22222222-2222-4222-8222-222222222222.webp",
      );
    database.exec(`VACUUM INTO '${sqlite.replaceAll("'", "''")}';`);
    mkdirSync(resolve(assets, "cv-images/recovery-user"), { recursive: true });
    const imagePath = resolve(
      assets,
      `cv-images/recovery-user/${imageId}.22222222-2222-4222-8222-222222222222.webp`,
    );
    writeFileSync(imagePath, "test-image-bytes");
    writeFileSync(
      checkpoint,
      JSON.stringify({ bookmark: "test-bookmark", recordedAt: new Date().toISOString() }),
    );
    writeFileSync(deleted, "[]");
    execFileSync(
      process.execPath,
      [
        "--import",
        "tsx",
        resolve(scripts, "create-recovery-manifest.ts"),
        "--auth-origin",
        "https://api.example.test",
        "--database",
        sqlite,
        "--assets",
        assets,
        "--checkpoint",
        checkpoint,
        "--output",
        manifest,
      ],
      { stdio: "pipe" },
    );
    assert.deepEqual(JSON.parse(verify()), {
      status: "verified",
      assets: 1,
      documents: 3,
      keys: 1,
      users: 1,
    });
    const unlisted = resolve(assets, "avatars/deleted-owner");
    mkdirSync(resolve(assets, "avatars"));
    writeFileSync(unlisted, "deleted personal avatar");
    writeFileSync(
      deleted,
      JSON.stringify([
        {
          userIdHash: sha256(new TextEncoder().encode("deleted-owner")),
          deletedAt: new Date().toISOString(),
        },
      ]),
    );
    assert.throws(() => verify(), /Command failed/);
    unlinkSync(unlisted);
    writeFileSync(deleted, "[]");
    symlinkSync(imagePath, unlisted);
    assert.throws(() => verify(), /Command failed/);
    unlinkSync(unlisted);
    assert.throws(() =>
      verify({ ...env, CV_DOCUMENT_KEY_V1: Buffer.alloc(32, 8).toString("base64url") }),
    );
    writeFileSync(
      deleted,
      JSON.stringify([
        {
          userIdHash: sha256(new TextEncoder().encode("recovery-user")),
          deletedAt: new Date().toISOString(),
        },
      ]),
    );
    assert.throws(() => verify(), /Command failed/);
    writeFileSync(deleted, "[]");
    writeFileSync(imagePath, "corrupted-image");
    assert.throws(() => verify(), /Command failed/);
    const withoutImages = JSON.parse(readFileSync(manifest, "utf8"));
    withoutImages.assets = [];
    writeFileSync(manifest, JSON.stringify(withoutImages));
    assert.throws(() => verify(), /Command failed/);
  } finally {
    database.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test("recovery requires each managed avatar's exact current registry generation", async () => {
  const cipher = await createCvDocumentCipher({
    activeKeyId: "v1",
    keys: { v1: Buffer.alloc(32, 7).toString("base64url") },
  });
  const generation = "22222222-2222-4222-8222-222222222222";
  const objectKey = `avatars/owner/${generation}`;
  const avatarUrl = `https://api.example.test/avatars/owner?v=${generation}`;
  const bytes = new TextEncoder().encode("avatar");
  const now = new Date().toISOString();
  const input = {
    authOrigin: "https://api.example.test",
    assets: async () => bytes,
    cipher,
    deletionLedger: [],
    documents: [],
    avatars: [{ userId: "owner", objectKey, avatarUrl, state: "ready" }],
    manifest: {
      version: 1 as const,
      bookmark: "bookmark",
      checkpointAt: now,
      createdAt: now,
      databaseSha256: "0".repeat(64),
      requiredKeyIds: [],
      assets: [{ key: objectKey, sha256: sha256(bytes) }],
    },
    users: [{ id: "owner", image: avatarUrl, deletionRequestedAt: null }],
  };
  assert.equal((await verifyRecoveryData(input)).assets, 1);
  await assert.rejects(verifyRecoveryData({ ...input, avatars: [] }), /missing from its registry/);
  await assert.rejects(
    verifyRecoveryData({
      ...input,
      avatars: [{ ...input.avatars[0], userId: "owner", objectKey, avatarUrl, state: "deleting" }],
    }),
    /does not match/,
  );
  await assert.rejects(
    verifyRecoveryData({ ...input, manifest: { ...input.manifest, assets: [] } }),
    /missing from the recovery manifest/,
  );
  await assert.rejects(
    verifyRecoveryData({
      ...input,
      manifest: {
        ...input.manifest,
        assets: [...input.manifest.assets, { key: "avatars/owner", sha256: sha256(bytes) }],
      },
    }),
    /no current registry entry/,
  );
  await assert.rejects(
    verifyRecoveryData({
      ...input,
      users: [
        {
          id: "owner",
          image: "https://api.example.test/avatars/owner?v=bad",
          deletionRequestedAt: null,
        },
      ],
    }),
    /does not match/,
  );
  await assert.rejects(
    verifyRecoveryData({
      ...input,
      avatars: [],
      manifest: { ...input.manifest, assets: [] },
      users: [
        {
          id: "owner",
          image: avatarUrl.replace("/avatars/", "/api/avatars/"),
          deletionRequestedAt: null,
        },
      ],
    }),
    /Invalid managed avatar reference/,
  );
  assert.equal(
    (
      await verifyRecoveryData({
        ...input,
        avatars: [],
        manifest: { ...input.manifest, assets: [] },
        users: [
          {
            id: "owner",
            image: avatarUrl.replace("api.example.test", "external.example.test"),
            deletionRequestedAt: null,
          },
        ],
      })
    ).assets,
    0,
  );
});

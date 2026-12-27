import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { sha256, verifyRecoveryData } from "../apps/server/scripts/lib/recovery-verification.ts";
import { buildManagedAvatarUrl } from "../apps/server/src/media/avatar/shared.ts";
import { createAccountBackupStream } from "../apps/server/src/account/backup.ts";
import { createCvDocumentCipher } from "../apps/server/src/cv/document-crypto.ts";
import { parseWebEnv } from "../apps/web/src/constants/env-schema.ts";
import { parseServerEnv } from "../apps/server/src/platform/env.ts";
import { createEventsHandler } from "../apps/server/src/analytics/events.ts";
import { createMediaWriteService } from "../apps/server/src/media/write-service.ts";
import { observeOperation } from "../apps/server/src/platform/operation-logging.ts";

await test("operation-privacy", async () => {
  const { info, error } = console;
  const records = [];
  const failure = new Error("private message");
  try {
    console.info = console.error = (...args) => records.push(args);
    assert.equal(await observeOperation("cv.save", async () => "private data"), "private data");
    await assert.rejects(
      observeOperation("cv.save", () => Promise.reject(failure)),
      (reason) => reason === failure,
    );
  } finally {
    console.info = info;
    console.error = error;
  }
  assert.equal(records.length, 2);
  for (const [index, outcome] of ["success", "failure"].entries()) {
    const [{ durationMs }] = records[index];
    assert.ok(Number.isFinite(durationMs));
    assert.deepEqual(records[index], [
      { event: "operation", operation: "cv.save", outcome, durationMs },
    ]);
  }
});

await test("separate application keys and owner-bound backups", async () => {
  const key = randomBytes(32).toString("base64url");
  const config = {
    BETTER_AUTH_URL: "https://api.example.test",
    WEB_ORIGINS: "https://example.test",
    CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
    CV_DOCUMENT_KEY_V1: key,
    BETTER_AUTH_SECRET: crypto.randomUUID(),
  };
  assert.throws(() => parseServerEnv({ ...config, BETTER_AUTH_SECRET: key }), /BETTER_AUTH_SECRET/);
  assert.throws(
    () => parseServerEnv({ ...config, GOOGLE_CLIENT_ID: "sample" }),
    /GOOGLE_CLIENT_SECRET/,
  );
  assert.ok(parseServerEnv(config));
  assert.throws(
    () => parseServerEnv({ ...config, BETTER_AUTH_SECRET: "replace-with-at-least-32-characters" }),
    /BETTER_AUTH_SECRET/,
  );
  const web = { VITE_SERVER_URL: config.BETTER_AUTH_URL };
  assert.deepEqual(parseWebEnv({ ...web, ...config }), web);
  assert.throws(
    () => parseWebEnv({ ...web, VITE_DOCUMENT_KEY: key }),
    (error) => error.message.includes("VITE_DOCUMENT_KEY") && !error.message.includes(key),
  );
  const cipher = await createCvDocumentCipher({ activeKeyId: "v1", keys: { v1: key } });
  const stored = await cipher.encrypt("private", "owner", 1);
  assert.equal(await cipher.decrypt(stored, "owner", 1), "private");
  await assert.rejects(cipher.decrypt(stored, "other", 1));
  await assert.rejects(cipher.decrypt(stored, "owner", 2));
  const payload = createEmptyCvDocument();
  const history = Array.from({ length: 11 }, (_, index) => ({ revision: index + 1 }));
  const backup = await new Response(
    createAccountBackupStream(
      { version: 2, history, images: [], savedVersions: [] },
      {
        loadAvatar: async () => null,
        loadHistory: async (entry) => {
          await Bun.sleep(history.length - entry.revision);
          return { ...entry, payload };
        },
      },
    ),
  ).json();
  assert.deepEqual(
    backup.history,
    history.map((entry) => ({ ...entry, payload })),
    "a backup must keep every revision in order when later reads finish first",
  );
});

await test("recovery rejects deleted owners, stale snapshots, missing keys and mismatched generations", async () => {
  const cipher = await createCvDocumentCipher({
    activeKeyId: "v1",
    keys: { v1: randomBytes(32).toString("base64url") },
  });
  const authOrigin = "https://api.example.test";
  const generation = crypto.randomUUID();
  const avatarUrl = buildManagedAvatarUrl(authOrigin, "owner", generation);
  const objectKey = "avatars/owner/" + generation;
  const bytes = randomBytes(32);
  const now = new Date().toISOString();
  const manifest = {
    bookmark: "snapshot",
    createdAt: now,
    version: 1,
    databaseSha256: sha256(bytes),
    checkpointAt: now,
    requiredKeyIds: ["v1"],
    assets: [{ key: objectKey, sha256: sha256(bytes) }],
  };
  const candidate = {
    cipher,
    authOrigin,
    manifest,
    users: [{ id: "owner", image: avatarUrl, deletionRequestedAt: null }],
    avatars: [{ userId: "owner", avatarUrl, objectKey, state: "ready" }],
    assets: async () => bytes,
    deletionLedger: [],
    documents: [
      {
        userId: "owner",
        payload: await cipher.encrypt(JSON.stringify(createEmptyCvDocument()), "owner", 1),
        version: 1,
      },
    ],
  };
  assert.deepEqual(await verifyRecoveryData(candidate), {
    assets: 1,
    users: 1,
    keys: 1,
    documents: 1,
  });
  await assert.rejects(
    verifyRecoveryData({
      ...candidate,
      deletionLedger: [{ userIdHash: sha256(new TextEncoder().encode("owner")), deletedAt: now }],
    }),
    /deleted/,
  );
  await assert.rejects(
    verifyRecoveryData({
      ...candidate,
      manifest: { ...manifest, checkpointAt: new Date(Date.now() - 31 * 86400000).toISOString() },
    }),
    /window/,
  );
  await assert.rejects(
    verifyRecoveryData({ ...candidate, manifest: { ...manifest, requiredKeyIds: [] } }),
    /encryption key/,
  );
  await assert.rejects(
    verifyRecoveryData({ ...candidate, assets: async () => new Uint8Array() }),
    /checksum/,
  );
  await assert.rejects(
    verifyRecoveryData({
      ...candidate,
      avatars: [{ ...candidate.avatars[0], objectKey: "avatars/owner/" + crypto.randomUUID() }],
    }),
    /current account image/,
  );
});

await test("cleanup crosses empty pages and preserves unsettled work for a day", async () => {
  const journal = new Map();
  const deleted = [];
  let first = true;
  const cipher = createCvDocumentCipher({
    activeKeyId: "v1",
    keys: { v1: randomBytes(32).toString("base64url") },
  });
  const service = createMediaWriteService({
    cipher,
    shouldKeepObject: async (_userId, id) => {
      if (id === "unchecked") throw new Error("Account check failed");
      return id.startsWith("active");
    },
    deleteObject: async (id) => {
      if (id === "undeletable") throw new Error("Deletion failed");
      deleted.push(id);
    },
    journal: {
      get: async (key) => journal.get(key) ?? null,
      put: async (key, value) => journal.set(key, value),
      delete: async (key) => journal.delete(key),
      list: async ({ prefix, cursor }) => {
        if (first) {
          first = false;
          return { keys: [], list_complete: false, cursor: "next" };
        }
        assert.equal(cursor, "next");
        return {
          keys: [...journal.keys()]
            .filter((key) => key.startsWith(prefix))
            .map((name) => ({ name })),
          list_complete: true,
        };
      },
    },
  });
  const waiting = Promise.withResolvers();
  const started = Promise.withResolvers();
  const pending = service.write("owner", "image", () => {
    started.resolve();
    return waiting.promise;
  });
  await started.promise;
  await service.resume();
  assert.equal(deleted.length, 0);
  await service.resume();
  assert.equal(journal.size, 1);
  assert.equal(JSON.stringify([...journal]).includes("owner"), false);
  waiting.resolve("uploaded");
  assert.equal(await pending, "uploaded");
  assert.equal(journal.size, 0);
  assert.equal(deleted.at(-1), "image");
  const [recent, old] = [23, 25].map((hours) =>
    new Date(Date.now() - hours * 60 * 60 * 1000).toISOString(),
  );
  await Promise.all(
    Object.entries({
      "active-recent": recent,
      "active-old": old,
      "active-undated": "unknown",
      "orphaned-recent": recent,
      "orphaned-old": old,
      unchecked: old,
      undeletable: old,
    }).map(async ([id, createdAt]) => {
      const intent = JSON.stringify({ userId: "owner", objectKey: id, createdAt });
      journal.set(
        `working-cv:media-write:${id}`,
        await (await cipher).encrypt(intent, `media-write:${id}`, 1),
      );
    }),
  );
  first = true;
  await service.resume();
  await assert.rejects(service.resume(), /cleanup is incomplete/);
  assert.deepEqual(
    new Set([...journal.keys()].map((key) => key.split(":").at(-1))),
    new Set(["active-recent", "active-undated", "orphaned-recent", "unchecked", "undeletable"]),
  );
  assert.deepEqual(new Set(deleted), new Set(["image", "orphaned-recent", "orphaned-old"]));
});

await test("product metrics exclude extra fields and reject query strings atomically", async () => {
  const points = [];
  const handler = createEventsHandler({
    EVENTS: { writeDataPoint: (point) => points.push(point) },
  });
  const send = (events) =>
    handler(
      new Request("https://api.example.test/api/events", {
        method: "POST",
        body: JSON.stringify({ events }),
      }),
    );
  const event = {
    action: "shown",
    name: "dashboard.open",
    path: "/dashboard",
    locale: "en",
    input: "private text",
    userId: "private account",
  };
  assert.equal((await send([event, { ...event, path: "/dashboard?resume=one" }])).status, 400);
  assert.deepEqual(points, []);
  assert.equal((await send([event])).status, 204);
  assert.deepEqual(points, [
    {
      blobs: ["shown", "dashboard.open", "/dashboard", "en"],
      doubles: [1],
      indexes: ["dashboard.open"],
    },
  ]);
});

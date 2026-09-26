import { afterEach, describe, expect, it, vi } from "vitest";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { createCvImageLifecycle, getCvImage, getReadableCvImage } from "./cv-image-lifecycle";
import { createCvImageHandler, isRuntimeCvImageReferenced } from "./cv-image";
import { createAccountImageImportHandler, restoreBackupDocument } from "./account-backup";
import {
  publishCvDocument,
  restoreCvRevision,
  saveCvDocument,
  syncPublishedCvDocument,
} from "./cv-documents";
import { applyCvVariant, saveCvVariant } from "./cv-variants";
import { createGuardedMediaBucket } from "./media-write";
import { isActiveUser } from "./auth";
import { createDocumentTestContext } from "./testing/local-d1";
import { createTestR2 } from "./testing/test-r2";

const IMAGE_ID = "00000000-0000-4000-8000-000000000001";
const WEBP = new Uint8Array([82, 73, 70, 70, 4, 0, 0, 0, 87, 69, 66, 80]);
const document = {
  ...createEmptyCvDocument(),
  projects: [
    {
      id: "project",
      title: "Retained",
      showInCv: true,
      images: [{ id: IMAGE_ID, width: 100, height: 100 }],
    },
  ],
  projectOrder: ["project"],
};
function gate() {
  let release: () => void = () => undefined;
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}
const databases: Array<Awaited<ReturnType<typeof createDocumentTestContext>>> = [];
afterEach(() => {
  for (const database of databases.splice(0)) database.sqlite.close();
});

async function setup() {
  const database = await createDocumentTestContext();
  databases.push(database);
  const bucket = createTestR2();
  const stored = new Set<string>();
  const storedObject = (key: string): R2Object => ({
    key,
    version: "1",
    size: WEBP.byteLength,
    etag: "etag",
    httpEtag: '"etag"',
    checksums: { toJSON: () => ({}) },
    uploaded: new Date(0),
    storageClass: "Standard",
    writeHttpMetadata: () => undefined,
  });
  bucket.put.mockImplementation(async (key) => {
    stored.add(key);
    return storedObject(key);
  });
  bucket.delete.mockImplementation(async (keys) => {
    for (const key of Array.isArray(keys) ? keys : [keys]) stored.delete(key);
  });
  bucket.head.mockImplementation(async (key) => (stored.has(key) ? storedObject(key) : null));
  const bindings = {
    ...database.context.bindings,
    AVATARS: bucket,
    BETTER_AUTH_SECRET: "valid-test-secret-at-least-32-characters",
    BETTER_AUTH_URL: "https://api.example.com",
    WEB_ORIGINS: "https://example.com",
    CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
    CV_DOCUMENT_KEY_V1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  };
  database.context.bindings = bindings;
  let now = new Date("2026-09-26T00:00:00Z");
  const referenced = vi
    .fn<(userId: string, imageId: string) => Promise<boolean>>()
    .mockImplementation((userId, imageId) => isRuntimeCvImageReferenced(bindings, userId, imageId));
  const lifecycle = createCvImageLifecycle({
    db: database.context.db,
    bucket,
    isImageReferenced: referenced,
    now: () => now,
  });
  async function upload(imageId = IMAGE_ID) {
    const image = await lifecycle.reserveUpload("owner", imageId);
    if (!image) throw new Error("Image reservation failed");
    await bucket.put(image.objectKey, WEBP);
    expect(await lifecycle.completeUpload(image)).toBe(true);
    return image;
  }
  const save = (expectedRevision = 0) =>
    saveCvDocument(database.context, {
      payload: JSON.stringify(document),
      version: 1,
      expectedRevision,
    });
  const handler = createCvImageHandler({
    bucket,
    lifecycle,
    getImage: (userId, imageId) => getReadableCvImage(database.context.db, userId, imageId),
    isActiveUser: async () => true,
    getSession: async () => ({ user: { id: "owner" } }),
    getPublicCv: async () => null,
    getSharedCv: async () => null,
  });
  return {
    ...database,
    bindings,
    bucket,
    stored,
    storedObject,
    referenced,
    lifecycle,
    upload,
    save,
    handler,
    advance: () => {
      now = new Date(now.getTime() + 16 * 60 * 1000);
    },
  };
}

const uploadRequest = () =>
  new Request("https://api.example.com/api/cv-images", {
    method: "POST",
    headers: { "content-type": "image/webp" },
    body: WEBP,
  });

describe("atomic CV image lifecycle", () => {
  it("bounds each cleanup invocation with full history and saved-version retention", async () => {
    const fixture = await setup();
    const payload = await fixture.context.documentCipher.encrypt(
      JSON.stringify(createEmptyCvDocument()),
      "owner",
      1,
    );
    for (let index = 0; index < 50; index++)
      fixture.sqlite
        .prepare(
          "INSERT INTO cv_document_revision (user_id,revision,payload,version,source) VALUES ('owner',?,?,1,'web')",
        )
        .run(index + 1, payload);
    for (let index = 0; index < 20; index++)
      fixture.sqlite
        .prepare(
          "INSERT INTO cv_variant (id,user_id,name,locale,payload,version) VALUES (?,'owner','Saved','en',?,1)",
        )
        .run(String(index), payload);
    for (let index = 0; index < 60; index++) {
      const id = `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`;
      const key = `cv-images/owner/${id}.11111111-1111-4111-8111-111111111111.webp`;
      fixture.stored.add(key);
      fixture.sqlite
        .prepare(
          "INSERT INTO cv_image (user_id,image_id,object_key,state,operation_id,delete_requested_at,updated_at) VALUES ('owner',?,?,'ready','initial',1,1)",
        )
        .run(id, key);
    }
    const queries = vi.spyOn(fixture.binding, "prepare");
    await fixture.lifecycle.resume();
    expect(queries.mock.calls.length).toBeLessThan(600);
    expect(fixture.stored.size).toBe(35);
    fixture.advance();
    await fixture.lifecycle.resume();
    fixture.advance();
    await fixture.lifecycle.resume();
    expect(fixture.stored.size).toBe(0);
  }, 20_000);

  it("blocks a save after deletion has checked references instead of deleting a newly retained image", async () => {
    const fixture = await setup();
    const image = await fixture.upload();
    const checked = gate();
    const proceed = gate();
    fixture.referenced.mockImplementationOnce(async (owner, id) => {
      const found = await isRuntimeCvImageReferenced(fixture.bindings, owner, id);
      expect(found).toBe(false);
      checked.release();
      await proceed.promise;
      return found;
    });
    const deletion = fixture.handler(
      new Request(`https://api.example.com/api/cv-images/${IMAGE_ID}`, { method: "DELETE" }),
    );
    await checked.promise;
    await expect(fixture.save()).rejects.toMatchObject({ extensions: { code: "CONFLICT" } });
    expect(fixture.sqlite.prepare("SELECT count(*) AS total FROM cv_document").get()?.total).toBe(
      0,
    );
    proceed.release();
    expect((await deletion).status).toBe(204);
    expect(fixture.stored.has(image.objectKey)).toBe(false);
  });

  it("guards publish, sync, history restore, saved versions and backup restore while deletion is checking", async () => {
    const fixture = await setup();
    await fixture.upload();
    await fixture.save();
    await publishCvDocument(fixture.context, { expectedRevision: 1, publicUrlEnabled: false });
    const snapshot = await fixture.context.db.query.publicCv.findFirst();
    if (!snapshot?.shareToken) throw new Error("Missing publication");
    const shareToken = snapshot.shareToken;
    const variant = await saveCvVariant(fixture.context, {
      name: "Version",
      locale: "en",
      expectedRevision: 1,
    });
    const checked = gate();
    const proceed = gate();
    fixture.referenced.mockImplementationOnce(async (owner, id) => {
      const found = await isRuntimeCvImageReferenced(fixture.bindings, owner, id);
      expect(found).toBe(true);
      checked.release();
      await proceed.promise;
      return found;
    });
    const deletion = fixture.lifecycle.remove("owner", IMAGE_ID);
    await checked.promise;
    const attempts = [
      () => fixture.save(1),
      () =>
        publishCvDocument(fixture.context, {
          expectedRevision: 1,
          publicUrlEnabled: true,
          expectedPublication: { shareToken: shareToken, publicUrlEnabled: false },
        }),
      () =>
        syncPublishedCvDocument(fixture.context, {
          expectedRevision: 1,
          expectedShareToken: shareToken,
        }),
      () => restoreCvRevision(fixture.context, 1, 1),
      () => saveCvVariant(fixture.context, { name: "Blocked", locale: "en", expectedRevision: 1 }),
      () => applyCvVariant(fixture.context, variant.id, 1),
      () =>
        restoreBackupDocument(fixture.context, {
          payload: JSON.stringify(document),
          version: 1,
          expectedRevision: 1,
        }),
    ];
    await attempts.reduce(async (previous, attempt) => {
      await previous;
      await expect(attempt()).rejects.toMatchObject({ extensions: { code: "CONFLICT" } });
    }, Promise.resolve());
    proceed.release();
    expect(await deletion).toBe(409);
    expect((await getCvImage(fixture.context.db, "owner", IMAGE_ID))?.state).toBe("ready");
    expect(fixture.stored.size).toBe(1);
    expect(fixture.sqlite.prepare("SELECT revision FROM cv_document").get()?.revision).toBe(1);
  });

  it.each(["upload", "import"])(
    "reserves the last quota slot atomically across concurrent upload and %s",
    async (second) => {
      const fixture = await setup();
      const insert = fixture.sqlite.prepare(
        "INSERT INTO cv_image (user_id,image_id,object_key,state,operation_id) VALUES ('owner',?,?,'ready',?)",
      );
      for (let i = 0; i < 59; i++)
        insert.run(`existing-${i}`, `cv-images/owner/existing-${i}.webp`, `existing-${i}`);
      const importer = createAccountImageImportHandler({
        bucket: fixture.bucket,
        lifecycle: fixture.lifecycle,
        getImage: (userId, imageId) => getCvImage(fixture.context.db, userId, imageId),
        accountIsActive: async () => true,
        getSession: async () => ({ user: { id: "owner" } }),
      });
      const responses = await Promise.all([
        fixture.handler(uploadRequest()),
        second === "upload"
          ? fixture.handler(uploadRequest())
          : importer(
              new Request(`https://api.example.com/api/account/import/images/${IMAGE_ID}`, {
                method: "PUT",
                headers: { "content-type": "image/webp" },
                body: WEBP,
              }),
            ),
      ]);
      expect(
        responses.map((response) => response.status).sort((left, right) => left - right),
      ).toEqual([201, 409]);
      expect(fixture.sqlite.prepare("SELECT count(*) AS total FROM cv_image").get()?.total).toBe(
        60,
      );
      expect(fixture.stored.size).toBe(1);
    },
  );

  it("fences a delayed checker after cron takes over and the same logical ID is imported again", async () => {
    const fixture = await setup();
    const original = await fixture.upload();
    const checked = gate();
    const proceed = gate();
    fixture.referenced.mockImplementationOnce(async () => {
      checked.release();
      await proceed.promise;
      return false;
    });
    const deletion = fixture.lifecycle.remove("owner", IMAGE_ID);
    await checked.promise;
    fixture.advance();
    await fixture.lifecycle.resume();
    const replacement = await fixture.upload();
    await fixture.save();
    expect(replacement.objectKey).not.toBe(original.objectKey);
    proceed.release();
    expect(await deletion).toBe(409);
    expect(fixture.stored).toEqual(new Set([replacement.objectKey]));
    expect((await getCvImage(fixture.context.db, "owner", IMAGE_ID))?.objectKey).toBe(
      replacement.objectKey,
    );
  });

  it("keeps a later generation safe when an earlier R2 delete response was lost and retries overlap", async () => {
    const fixture = await setup();
    const original = await fixture.upload();
    fixture.bucket.delete.mockImplementationOnce(async () => {
      fixture.stored.delete(original.objectKey);
      throw new Error("Delete response lost");
    });
    await expect(fixture.lifecycle.remove("owner", IMAGE_ID)).rejects.toThrow(
      "Delete response lost",
    );
    const pending = gate();
    const proceed = gate();
    fixture.bucket.delete.mockImplementationOnce(async () => {
      pending.release();
      await proceed.promise;
      fixture.stored.delete(original.objectKey);
    });
    const retry = fixture.lifecycle.resume();
    await pending.promise;
    await fixture.lifecycle.resume();
    const replacement = await fixture.upload();
    proceed.release();
    await retry;
    expect(fixture.stored).toEqual(new Set([replacement.objectKey]));
    expect((await getCvImage(fixture.context.db, "owner", IMAGE_ID))?.state).toBe("ready");
  });

  it("cleans a late upload after cron cancels its reservation without deleting the replacement generation", async () => {
    const fixture = await setup();
    const original = await fixture.lifecycle.reserveUpload("owner", IMAGE_ID);
    if (!original) throw new Error("Missing reservation");
    const pending = gate();
    const proceed = gate();
    fixture.bucket.put.mockImplementationOnce(async (key) => {
      pending.release();
      await proceed.promise;
      fixture.stored.add(key);
      return fixture.storedObject(key);
    });
    const guarded = createGuardedMediaBucket(fixture.bindings, async () => true);
    const writing = guarded.put(original.objectKey, WEBP);
    await pending.promise;
    fixture.advance();
    await fixture.lifecycle.resume();
    const replacement = await fixture.upload();
    proceed.release();
    await writing;
    expect(await fixture.lifecycle.completeUpload(original)).toBe(false);
    expect(fixture.stored).toEqual(new Set([replacement.objectKey]));
  });

  it("does not recreate media when account deletion finishes during an upload", async () => {
    const fixture = await setup();
    const image = await fixture.lifecycle.reserveUpload("owner", IMAGE_ID);
    if (!image) throw new Error("Missing reservation");
    const pending = gate();
    const proceed = gate();
    fixture.bucket.put.mockImplementationOnce(async (key) => {
      pending.release();
      await proceed.promise;
      fixture.stored.add(key);
      return fixture.storedObject(key);
    });
    const writing = createGuardedMediaBucket(fixture.bindings, (userId) =>
      isActiveUser(fixture.bindings, userId),
    ).put(image.objectKey, WEBP);
    await pending.promise;
    fixture.sqlite.exec("DELETE FROM user WHERE id='owner'");
    proceed.release();
    await writing;
    expect(await fixture.lifecycle.completeUpload(image)).toBe(false);
    expect(fixture.stored.size).toBe(0);
    expect(await getCvImage(fixture.context.db, "owner", IMAGE_ID)).toBeNull();
  });

  it("retains failed upload cleanup for cron and prevents missing images from becoming document references", async () => {
    const fixture = await setup();
    fixture.bucket.put.mockRejectedValueOnce(new Error("Upload failed"));
    fixture.bucket.delete.mockRejectedValueOnce(new Error("Cleanup unavailable"));
    await expect(fixture.handler(uploadRequest())).rejects.toThrow("Cleanup unavailable");
    expect(fixture.sqlite.prepare("SELECT state FROM cv_image").get()?.state).toBe("deleting");
    await fixture.lifecycle.resume();
    expect(fixture.sqlite.prepare("SELECT count(*) AS total FROM cv_image").get()?.total).toBe(0);
    await expect(fixture.save()).rejects.toMatchObject({ extensions: { code: "CONFLICT" } });
  });
  it("retries retained deletion intents after history expires while preserving the currently referenced image", async () => {
    const fixture = await setup();
    const ids = Array.from(
      { length: 60 },
      (_, index) => `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
    );
    const images = await Promise.all(ids.map((id) => fixture.upload(id)));
    const original = {
      ...createEmptyCvDocument(),
      projects: Array.from({ length: 20 }, (_, index) => ({
        id: `project-${index}`,
        title: "Gallery",
        showInCv: true,
        images: ids.slice(index * 3, index * 3 + 3).map((id) => ({ id, width: 100, height: 100 })),
      })),
    };
    await saveCvDocument(fixture.context, {
      expectedRevision: 0,
      version: 1,
      payload: JSON.stringify(original),
    });
    await fixture.save(1);
    expect(await Promise.all(ids.map((id) => fixture.lifecycle.remove("owner", id)))).toEqual(
      Array.from({ length: 60 }, () => 409),
    );
    await fixture.lifecycle.resume();
    expect(fixture.stored.size).toBe(60);
    expect(
      fixture.sqlite
        .prepare("SELECT count(*) AS total FROM cv_image WHERE delete_requested_at IS NOT NULL")
        .get()?.total,
    ).toBe(60);
    await Array.from({ length: 50 }, (_, index) => index + 2).reduce(
      async (previous, expectedRevision) => {
        await previous;
        await fixture.save(expectedRevision);
      },
      Promise.resolve(),
    );
    for (let pass = 0; pass < 3; pass++) {
      fixture.advance();
      // eslint-disable-next-line no-await-in-loop -- Each scheduled sweep observes the previous sweep's persisted progress.
      await fixture.lifecycle.resume();
    }
    const retained = images.find((image) => image.imageId === IMAGE_ID);
    if (!retained) throw new Error("Missing retained fixture");
    expect(fixture.stored).toEqual(new Set([retained.objectKey]));
    expect((await getCvImage(fixture.context.db, "owner", IMAGE_ID))?.state).toBe("ready");
    expect(fixture.sqlite.prepare("SELECT count(*) AS total FROM cv_image").get()?.total).toBe(1);
    const available = await Promise.all(
      ids.slice(1).map((id) => fixture.lifecycle.reserveUpload("owner", id)),
    );
    expect(available.every(Boolean)).toBe(true);
    expect(fixture.sqlite.prepare("SELECT count(*) AS total FROM cv_image").get()?.total).toBe(60);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { createAvatarLifecycle } from "./avatar-lifecycle";
import { createAvatarHandler } from "./avatar";
import { avatarObjectKeyFromUrl } from "./avatar-shared";
import { createGuardedMediaBucket } from "./media-write";
import { isActiveUser } from "./auth";
import { createDocumentTestContext } from "./testing/local-d1";
import { createTestR2 } from "./testing/test-r2";

const PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0]);
const ORIGIN = "https://api.example.com";
function gate() {
  let release: () => void = () => undefined;
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}
const databases: Array<Awaited<ReturnType<typeof createDocumentTestContext>>> = [];
afterEach(() => {
  vi.restoreAllMocks();
  for (const database of databases.splice(0)) database.sqlite.close();
});
async function setup() {
  const database = await createDocumentTestContext();
  databases.push(database);
  const bucket = createTestR2();
  const stored = new Map<string, Uint8Array<ArrayBuffer>>();
  const object = (key: string) =>
    ({
      key,
      version: "1",
      size: PNG.byteLength,
      etag: "etag",
      httpEtag: '"etag"',
      checksums: { toJSON: () => ({}) },
      uploaded: new Date(0),
      storageClass: "Standard",
      writeHttpMetadata: (headers: Headers) => headers.set("content-type", "image/png"),
    }) satisfies R2Object;
  const write = async (key: string, value: Parameters<R2Bucket["put"]>[1]) => {
    if (!(value instanceof Uint8Array)) throw new Error("Expected avatar bytes");
    if (stored.has(key)) throw new Error("Immutable object already exists");
    stored.set(key, new Uint8Array(value));
    return object(key);
  };
  bucket.put.mockImplementation(write);
  const erase = async (keys: string | string[]) => {
    for (const key of Array.isArray(keys) ? keys : [keys]) stored.delete(key);
  };
  bucket.delete.mockImplementation(erase);
  bucket.get.mockImplementation(async (key) => {
    const bytes = stored.get(key);
    if (!bytes) return null;
    const response = new Response(bytes);
    if (!response.body) throw new Error("Missing body");
    return {
      ...object(key),
      writeHttpMetadata: (headers: Headers) => headers.set("content-type", "image/png"),
      body: response.body,
      bodyUsed: false,
      arrayBuffer: () => response.arrayBuffer(),
      bytes: () => response.bytes(),
      text: () => response.text(),
      json: <T>() => response.json() as Promise<T>,
      blob: () => response.blob(),
    };
  });
  const bindings = {
    ...database.context.bindings,
    AVATARS: bucket,
    BETTER_AUTH_SECRET: "valid-test-secret-at-least-32-characters",
    BETTER_AUTH_URL: ORIGIN,
    WEB_ORIGINS: "https://example.com",
    CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
    CV_DOCUMENT_KEY_V1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  };
  let now = new Date("2026-09-26T00:00:00Z");
  const active = (userId: string) => isActiveUser(bindings, userId);
  const lifecycle = createAvatarLifecycle({
    db: database.context.db,
    bucket: createGuardedMediaBucket(bindings, active),
    accountIsActive: active,
    authOrigin: ORIGIN,
    now: () => now,
  });
  const handler = createAvatarHandler({
    bucket,
    lifecycle,
    accountIsActive: active,
    getSession: async () => ({ user: { id: "owner" } }),
  });
  const put = () =>
    handler(
      new Request(`${ORIGIN}/api/avatar`, {
        method: "PUT",
        headers: { "content-type": "image/png" },
        body: PNG,
      }),
    );
  const remove = () => handler(new Request(`${ORIGIN}/api/avatar`, { method: "DELETE" }));
  const current = async () => (await lifecycle.getCurrent("owner"))?.image ?? null;
  const replace = (expectedImage: string | null) =>
    lifecycle.replace("owner", expectedImage, PNG, "image/png");
  return {
    ...database,
    bucket,
    stored,
    object,
    write,
    erase,
    bindings,
    lifecycle,
    handler,
    put,
    remove,
    current,
    replace,
    advance: () => {
      now = new Date(now.getTime() + 16 * 60 * 1000);
    },
  };
}
function key(url: string | null) {
  if (!url) throw new Error("Missing avatar URL");
  const objectKey = avatarObjectKeyFromUrl(url, "owner");
  if (!objectKey) throw new Error("Invalid avatar URL");
  return objectKey;
}

describe("atomic avatar lifecycle", () => {
  it("a delayed DELETE cannot remove a replacement committed by a concurrent PUT", async () => {
    const fixture = await setup();
    const previous = await fixture.replace(null);
    const entered = gate();
    const resume = gate();
    fixture.bucket.delete.mockImplementationOnce(async (keys) => {
      entered.release();
      await resume.promise;
      await fixture.erase(keys);
    });
    const deleting = fixture.remove();
    await entered.promise;
    expect((await fixture.put()).status).toBe(200);
    const replacement = await fixture.current();
    expect(replacement).not.toBe(previous);
    resume.release();
    expect((await deleting).status).toBe(204);
    expect(fixture.stored.has(key(replacement))).toBe(true);
    expect(fixture.stored.has(key(previous))).toBe(false);
    expect((await fixture.handler(new Request(String(replacement)))).status).toBe(200);
  });
  it("DELETE fences an already-written PUT before it can restore the cleared URL", async () => {
    const fixture = await setup();
    const entered = gate();
    const resume = gate();
    fixture.bucket.put.mockImplementationOnce(async (objectKey, value) => {
      const stored = await fixture.write(objectKey, value);
      entered.release();
      await resume.promise;
      return stored;
    });
    const uploading = fixture.put();
    await entered.promise;
    expect((await fixture.remove()).status).toBe(204);
    resume.release();
    expect((await uploading).status).toBe(409);
    expect(await fixture.current()).toBeNull();
    expect(fixture.stored.size).toBe(0);
  });
  it("concurrent PUTs publish one immutable generation and discard the losing bytes", async () => {
    const fixture = await setup();
    const entered = gate();
    const resume = gate();
    fixture.bucket.put.mockImplementationOnce(async (objectKey, value) => {
      const stored = await fixture.write(objectKey, value);
      entered.release();
      await resume.promise;
      return stored;
    });
    const first = fixture.put();
    await entered.promise;
    expect((await fixture.put()).status).toBe(200);
    const winner = await fixture.current();
    resume.release();
    expect((await first).status).toBe(409);
    expect(await fixture.current()).toBe(winner);
    expect([...fixture.stored.keys()]).toEqual([key(winner)]);
  });
  it("a stale DELETE cannot clear or delete a newer avatar", async () => {
    const fixture = await setup();
    const previous = await fixture.replace(null);
    const replacement = await fixture.replace(previous);
    expect(await fixture.lifecycle.remove("owner", previous)).toBe(false);
    expect(await fixture.current()).toBe(replacement);
    expect([...fixture.stored.keys()]).toEqual([key(replacement)]);
  });
  it("a failed old-object deletion remains durable without failing the committed replacement", async () => {
    const fixture = await setup();
    const previous = await fixture.replace(null);
    fixture.bucket.delete.mockRejectedValueOnce(new Error("R2 unavailable"));
    const replacement = await fixture.replace(previous);
    expect(replacement).not.toBeNull();
    expect(
      fixture.sqlite
        .prepare("SELECT state FROM avatar_object WHERE object_key=?")
        .get(key(previous))?.state,
    ).toBe("deleting");
    await fixture.lifecycle.resume();
    expect([...fixture.stored.keys()]).toEqual([key(replacement)]);
    expect(await fixture.current()).toBe(replacement);
  });
  it("DELETE retries failed cleanup and keeps the detached image unreadable", async () => {
    const fixture = await setup();
    const previous = await fixture.replace(null);
    fixture.bucket.delete.mockRejectedValueOnce(new Error("R2 unavailable"));
    expect((await fixture.remove()).status).toBe(204);
    expect(await fixture.current()).toBeNull();
    expect((await fixture.handler(new Request(String(previous)))).status).toBe(404);
    expect(fixture.stored.size).toBe(1);
    await fixture.lifecycle.resume();
    expect(fixture.stored.size).toBe(0);
  });
  it("cron cancels stale uploads, and late bytes cannot overwrite a later generation", async () => {
    const fixture = await setup();
    const entered = gate();
    const resume = gate();
    fixture.bucket.put.mockImplementationOnce(async (objectKey, value) => {
      entered.release();
      await resume.promise;
      return fixture.write(objectKey, value);
    });
    const uploading = fixture.put();
    await entered.promise;
    fixture.advance();
    await fixture.lifecycle.resume();
    expect((await fixture.put()).status).toBe(200);
    const winner = await fixture.current();
    resume.release();
    expect((await uploading).status).toBe(409);
    expect(await fixture.current()).toBe(winner);
    expect([...fixture.stored.keys()]).toEqual([key(winner)]);
  });
  it("account deletion removes a late R2 write after the registry cascades away", async () => {
    const fixture = await setup();
    const entered = gate();
    const resume = gate();
    fixture.bucket.put.mockImplementationOnce(async (objectKey, value) => {
      entered.release();
      await resume.promise;
      return fixture.write(objectKey, value);
    });
    const uploading = fixture.put();
    await entered.promise;
    fixture.sqlite.exec("DELETE FROM user WHERE id='owner'");
    resume.release();
    expect((await uploading).status).toBe(409);
    expect(fixture.stored.size).toBe(0);
    expect(fixture.sqlite.prepare("SELECT count(*) AS count FROM avatar_object").get()?.count).toBe(
      0,
    );
  });
  it("a rejected write with bytes already stored leaves retryable cleanup", async () => {
    const fixture = await setup();
    fixture.bucket.put.mockImplementationOnce(async (objectKey, value) => {
      await fixture.write(objectKey, value);
      throw new Error("Response lost");
    });
    fixture.bucket.delete.mockRejectedValueOnce(new Error("Cleanup unavailable"));
    await expect(fixture.put()).rejects.toThrow("Response lost");
    expect(await fixture.current()).toBeNull();
    expect(fixture.sqlite.prepare("SELECT state FROM avatar_object").get()?.state).toBe("deleting");
    await fixture.lifecycle.resume();
    expect(fixture.stored.size).toBe(0);
  });
  it("preserves the committed generation when the D1 batch response is lost", async () => {
    const fixture = await setup();
    const batch = fixture.binding.batch.bind(fixture.binding);
    vi.spyOn(fixture.binding, "batch").mockImplementationOnce(async (statements) => {
      await batch(statements);
      throw new Error("D1 response lost");
    });
    await expect(fixture.put()).rejects.toThrow("D1 response lost");
    const committed = await fixture.current();
    expect(committed).not.toBeNull();
    expect([...fixture.stored.keys()]).toEqual([key(committed)]);
    expect(fixture.sqlite.prepare("SELECT state FROM avatar_object").get()?.state).toBe("ready");
    await fixture.lifecycle.resume();
    expect((await fixture.handler(new Request(String(committed)))).status).toBe(200);
  });
  it("a duplicate generated key cannot overwrite an existing immutable object", async () => {
    const fixture = await setup();
    vi.spyOn(crypto, "randomUUID").mockReturnValue("00000000-0000-4000-8000-000000000000");
    const previous = await fixture.replace(null);
    expect(await fixture.replace(previous)).toBeNull();
    expect(fixture.bucket.put).toHaveBeenCalledOnce();
    expect([...fixture.stored.keys()]).toEqual([key(previous)]);
  });
  it("bounds each cron run to 25 cleanup objects and preserves the current ready avatar", async () => {
    const fixture = await setup();
    const current = await fixture.replace(null);
    for (let index = 1; index <= 40; index++) {
      const generation = `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`;
      const objectKey = `avatars/owner/${generation}`;
      fixture.stored.set(objectKey, PNG);
      fixture.sqlite
        .prepare(
          "INSERT INTO avatar_object (object_key,user_id,avatar_url,state,updated_at) VALUES (?,'owner',?,'uploading',0)",
        )
        .run(objectKey, `${ORIGIN}/avatars/owner?v=${generation}`);
    }
    await fixture.lifecycle.resume();
    expect(fixture.stored.size).toBe(16);
    await fixture.lifecycle.resume();
    expect([...fixture.stored.keys()]).toEqual([key(current)]);
    expect(await fixture.current()).toBe(current);
  });
});

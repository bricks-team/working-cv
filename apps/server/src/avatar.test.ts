import { beforeEach, describe, expect, it, vi } from "vitest";
import { createAvatarHandler } from "./avatar";
import type { AvatarLifecycle } from "./avatar-lifecycle";
import { createTestR2 } from "./testing/test-r2";

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const GENERATION = "00000000-0000-4000-8000-000000000000";
const AVATAR_URL = `https://api.working.cv/avatars/user-1?v=${GENERATION}`;
function createHandler({ authenticated = true, active = true } = {}) {
  const bucket = createTestR2();
  const lifecycle = {
    getCurrent: vi.fn<AvatarLifecycle["getCurrent"]>().mockResolvedValue({ image: null }),
    isReadable: vi.fn<AvatarLifecycle["isReadable"]>().mockResolvedValue(true),
    replace: vi.fn<AvatarLifecycle["replace"]>().mockResolvedValue(AVATAR_URL),
    remove: vi.fn<AvatarLifecycle["remove"]>().mockResolvedValue(true),
    resume: vi.fn<AvatarLifecycle["resume"]>(),
  };
  const handler = createAvatarHandler({
    accountIsActive: vi.fn<(userId: string) => Promise<boolean>>().mockResolvedValue(active),
    bucket,
    getSession: async () => (authenticated ? { user: { id: "user-1" } } : null),
    lifecycle,
  });
  return { bucket, handler, lifecycle };
}

describe("avatar handler", () => {
  beforeEach(() => vi.restoreAllMocks());
  it("requires authentication before changing an avatar", async () => {
    const { lifecycle, handler } = createHandler({ authenticated: false });
    const response = await handler(
      new Request("https://api.working.cv/api/avatar", {
        body: PNG_BYTES,
        headers: { "content-type": "image/png" },
        method: "PUT",
      }),
    );
    expect(response.status).toBe(401);
    expect(lifecycle.replace).not.toHaveBeenCalled();
  });
  it.each([undefined, "1"])(
    "bounds uploads with an absent or understated content length (%s)",
    async (declaredLength) => {
      const { handler, lifecycle } = createHandler();
      const cancel = vi.fn<() => void>();
      const headers = new Headers({ "content-type": "image/png" });
      if (declaredLength) headers.set("content-length", declaredLength);
      const body = new ReadableStream<Uint8Array>({
        pull(controller) {
          controller.enqueue(new Uint8Array(256 * 1024));
        },
        cancel,
      });
      const request = new Request("https://api.working.cv/api/avatar", {
        method: "PUT",
        headers,
        body,
        duplex: "half",
      } as RequestInit);
      expect((await handler(request)).status).toBe(413);
      expect(cancel).toHaveBeenCalledOnce();
      expect(lifecycle.replace).not.toHaveBeenCalled();
    },
  );
  it("passes verified bytes and the observed image to the lifecycle CAS", async () => {
    const { handler, lifecycle } = createHandler();
    lifecycle.getCurrent.mockResolvedValue({ image: "https://provider.example/image" });
    const response = await handler(
      new Request("https://api.working.cv/api/avatar", {
        body: PNG_BYTES,
        headers: { "content-type": "image/png" },
        method: "PUT",
      }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ url: AVATAR_URL });
    expect(lifecycle.replace).toHaveBeenCalledWith(
      "user-1",
      "https://provider.example/image",
      PNG_BYTES,
      "image/png",
    );
  });
  it("returns a conflict when another writer wins", async () => {
    const { handler, lifecycle } = createHandler();
    lifecycle.replace.mockResolvedValue(null);
    expect(
      (
        await handler(
          new Request("https://api.working.cv/api/avatar", {
            body: PNG_BYTES,
            headers: { "content-type": "image/png" },
            method: "PUT",
          }),
        )
      ).status,
    ).toBe(409);
  });
  it("serves only the current registered immutable generation", async () => {
    const { bucket, handler, lifecycle } = createHandler();
    const body = new Response(PNG_BYTES).body;
    if (!body) throw new Error("Missing body");
    bucket.get.mockResolvedValue({
      key: "fixture",
      version: "1",
      size: PNG_BYTES.byteLength,
      etag: "etag",
      httpEtag: '"etag"',
      checksums: { toJSON: () => ({}) },
      uploaded: new Date(0),
      storageClass: "Standard",
      body,
      bodyUsed: false,
      arrayBuffer: async () => PNG_BYTES.buffer,
      bytes: async () => PNG_BYTES,
      text: async () => "",
      json: async <T>() => JSON.parse("null") as T,
      blob: async () => new Blob([PNG_BYTES]),
      writeHttpMetadata: (headers) => headers.set("content-type", "image/png"),
    });
    const response = await handler(new Request(AVATAR_URL));
    expect(response.status).toBe(200);
    expect(bucket.get).toHaveBeenCalledWith(`avatars/user-1/${GENERATION}`);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(response.headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
    lifecycle.isReadable.mockResolvedValue(false);
    expect((await handler(new Request(AVATAR_URL))).status).toBe(404);
  });
  it.each(["", "?v=old", `?v=${GENERATION}&v=${GENERATION}`])(
    "rejects noncanonical generation requests (%s)",
    async (query) => {
      const { handler, bucket } = createHandler();
      expect(
        (await handler(new Request(`https://api.working.cv/avatars/user-1${query}`))).status,
      ).toBe(404);
      expect(bucket.get).not.toHaveBeenCalled();
    },
  );
  it("rejects executable and mislabeled image content", async () => {
    const { lifecycle, handler } = createHandler();
    const response = await handler(
      new Request("https://api.working.cv/api/avatar", {
        body: new TextEncoder().encode("<svg><script /></svg>"),
        headers: { "content-type": "image/png" },
        method: "PUT",
      }),
    );
    expect(response.status).toBe(415);
    expect(lifecycle.replace).not.toHaveBeenCalled();
  });
  it("stops serving stored avatars while account deletion is pending", async () => {
    const { bucket, handler } = createHandler({ active: false });
    expect((await handler(new Request(AVATAR_URL))).status).toBe(404);
    expect(bucket.get).not.toHaveBeenCalled();
  });
  it("clears only the observed avatar through the lifecycle", async () => {
    const { handler, lifecycle } = createHandler();
    lifecycle.getCurrent.mockResolvedValue({ image: AVATAR_URL });
    expect(
      (await handler(new Request("https://api.working.cv/api/avatar", { method: "DELETE" })))
        .status,
    ).toBe(204);
    expect(lifecycle.remove).toHaveBeenCalledWith("user-1", AVATAR_URL);
  });
});

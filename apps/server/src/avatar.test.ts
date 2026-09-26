import { beforeEach, describe, expect, it, vi } from "vitest";
import { createAvatarHandler } from "./avatar";

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);

function createBucket() {
  return {
    delete: vi.fn().mockResolvedValue(undefined),
    get: vi.fn().mockResolvedValue(null),
    put: vi.fn().mockResolvedValue({}),
  };
}

function createHandler({ authenticated = true, active = true } = {}) {
  const bucket = createBucket();
  const updateAvatarUrl = vi.fn().mockResolvedValue(undefined);
  const handler = createAvatarHandler({
    accountIsActive: vi.fn().mockResolvedValue(active),
    bucket,
    getSession: vi.fn().mockResolvedValue(authenticated ? { user: { id: "user-1" } } : null),
    updateAvatarUrl,
  });
  return { bucket, handler, updateAvatarUrl };
}

describe("avatar handler", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("requires authentication before changing an avatar", async () => {
    const { bucket, handler } = createHandler({ authenticated: false });
    const response = await handler(
      new Request("https://api.working.cv/api/avatar", {
        body: PNG_BYTES,
        headers: { "content-type": "image/png" },
        method: "PUT",
      }),
    );

    expect(response.status).toBe(401);
    expect(bucket.put).not.toHaveBeenCalled();
  });

  it("removes a late upload after account deletion and does not update its profile", async () => {
    const { bucket, handler, updateAvatarUrl } = createHandler({ active: false });
    const response = await handler(
      new Request("https://api.working.cv/api/avatar", {
        body: PNG_BYTES,
        headers: { "content-type": "image/png" },
        method: "PUT",
      }),
    );
    expect(response.status).toBe(401);
    expect(bucket.put).toHaveBeenCalledOnce();
    expect(bucket.delete).toHaveBeenCalledWith("avatars/user-1");
    expect(updateAvatarUrl).not.toHaveBeenCalled();
  });

  it.each([undefined, "1"])(
    "bounds uploads with an absent or understated content length (%s)",
    async (declaredLength) => {
      const { handler, bucket } = createHandler();
      const cancel = vi.fn();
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
      expect(bucket.put).not.toHaveBeenCalled();
    },
  );

  it("stores a verified image under the authenticated user key", async () => {
    vi.spyOn(crypto, "randomUUID").mockReturnValue("00000000-0000-4000-8000-000000000000");
    const { bucket, handler, updateAvatarUrl } = createHandler();
    const response = await handler(
      new Request("https://api.working.cv/api/avatar", {
        body: PNG_BYTES,
        headers: { "content-type": "image/png" },
        method: "PUT",
      }),
    );

    expect(response.status).toBe(200);
    expect(bucket.put).toHaveBeenCalledWith(
      "avatars/user-1",
      expect.any(Uint8Array),
      expect.objectContaining({
        httpMetadata: { cacheControl: expect.any(String), contentType: "image/png" },
      }),
    );
    expect(updateAvatarUrl).toHaveBeenCalledWith(
      "user-1",
      "https://api.working.cv/avatars/user-1?v=00000000-0000-4000-8000-000000000000",
    );
  });

  it("serves cached R2 avatars to cross-origin PDF clients", async () => {
    const { bucket, handler } = createHandler();
    bucket.get.mockResolvedValue({
      body: new Blob([PNG_BYTES]),
      httpEtag: '"avatar-etag"',
      writeHttpMetadata: (headers: Headers) => headers.set("content-type", "image/png"),
    });

    const response = await handler(
      new Request("https://api.working.cv/avatars/user-1?v=avatar-version"),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(response.headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("etag")).toBe('"avatar-etag"');
  });

  it("rejects executable and mislabeled image content", async () => {
    const { bucket, handler } = createHandler();
    const response = await handler(
      new Request("https://api.working.cv/api/avatar", {
        body: new TextEncoder().encode("<svg><script /></svg>"),
        headers: { "content-type": "image/png" },
        method: "PUT",
      }),
    );

    expect(response.status).toBe(415);
    expect(bucket.put).not.toHaveBeenCalled();
  });

  it("stops serving a stored avatar when the account is pending deletion", async () => {
    const { bucket, handler } = createHandler({ active: false });
    const response = await handler(new Request("https://api.working.cv/avatars/user-1"));

    expect(response.status).toBe(404);
    expect(bucket.get).not.toHaveBeenCalled();
  });

  it("rejects images larger than one megabyte", async () => {
    const oversizedPng = new Uint8Array(1024 * 1024 + 1);
    oversizedPng.set(PNG_BYTES);
    const { bucket, handler } = createHandler();
    const response = await handler(
      new Request("https://api.working.cv/api/avatar", {
        body: oversizedPng,
        headers: { "content-type": "image/png" },
        method: "PUT",
      }),
    );

    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: "Avatar must be between 1 byte and 1 MB" });
    expect(bucket.put).not.toHaveBeenCalled();
  });

  it("clears the database reference before deleting the stored object", async () => {
    const { bucket, handler, updateAvatarUrl } = createHandler();
    const response = await handler(
      new Request("https://api.working.cv/api/avatar", { method: "DELETE" }),
    );

    expect(response.status).toBe(204);
    expect(updateAvatarUrl).toHaveBeenCalledWith("user-1", null);
    expect(bucket.delete).toHaveBeenCalledWith("avatars/user-1");
  });
});

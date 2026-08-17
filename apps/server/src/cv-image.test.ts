import { describe, expect, it, vi } from "vitest";
import { createCvImageHandler, MAX_CV_IMAGE_BYTES } from "./cv-image";

const WEBP_BYTES = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x04, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
]);

function createDependencies() {
  return {
    bucket: {
      delete: vi.fn(),
      get: vi.fn(),
      list: vi.fn().mockResolvedValue({ objects: [] }),
      put: vi.fn(),
    },
    getPublicCv: vi.fn(),
    getSession: vi.fn().mockResolvedValue({ user: { id: "user-1" } }),
  };
}

describe("CV image handler", () => {
  it("requires authentication for uploads", async () => {
    const dependencies = createDependencies();
    dependencies.getSession.mockResolvedValue(null);
    const handler = createCvImageHandler(dependencies);

    const response = await handler(
      new Request("https://api.working.cv/api/cv-images", {
        body: WEBP_BYTES,
        headers: { "content-type": "image/webp" },
        method: "POST",
      }),
    );

    expect(response.status).toBe(401);
    expect(dependencies.bucket.put).not.toHaveBeenCalled();
  });

  it("stores a verified WebP under the authenticated user prefix", async () => {
    const dependencies = createDependencies();
    const handler = createCvImageHandler(dependencies);
    const response = await handler(
      new Request("https://api.working.cv/api/cv-images", {
        body: WEBP_BYTES,
        headers: { "content-type": "image/webp" },
        method: "POST",
      }),
    );

    expect(response.status).toBe(201);
    const { id } = (await response.json()) as { id: string };
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(dependencies.bucket.put).toHaveBeenCalledWith(
      `cv-images/user-1/${id}.webp`,
      expect.any(ArrayBuffer),
      expect.objectContaining({
        httpMetadata: expect.objectContaining({ contentType: "image/webp" }),
      }),
    );
  });

  it("rejects oversized images", async () => {
    const dependencies = createDependencies();
    const handler = createCvImageHandler(dependencies);
    const response = await handler(
      new Request("https://api.working.cv/api/cv-images", {
        body: new Uint8Array(MAX_CV_IMAGE_BYTES + 1),
        headers: { "content-type": "image/webp" },
        method: "POST",
      }),
    );

    expect(response.status).toBe(413);
  });

  it("only serves public images referenced by the current public CV", async () => {
    const dependencies = createDependencies();
    dependencies.getPublicCv.mockResolvedValue({
      payload: JSON.stringify({
        positions: [{ images: [{ id: "00000000-0000-4000-8000-000000000001" }] }],
      }),
      userId: "user-1",
    });
    dependencies.bucket.get.mockResolvedValue({
      body: new Blob([WEBP_BYTES]),
      httpEtag: '"etag"',
      writeHttpMetadata: (headers: Headers) => headers.set("content-type", "image/webp"),
    });
    const handler = createCvImageHandler(dependencies);

    const response = await handler(
      new Request("https://api.working.cv/cv-images/hak/00000000-0000-4000-8000-000000000001"),
    );
    const hidden = await handler(
      new Request("https://api.working.cv/cv-images/hak/00000000-0000-4000-8000-000000000002"),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(hidden.status).toBe(404);
    expect(dependencies.bucket.get).toHaveBeenCalledTimes(1);
  });
});

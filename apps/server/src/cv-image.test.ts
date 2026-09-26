import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createCvImageHandler,
  createRuntimeCvImageHandler,
  isRuntimeCvImageReferenced,
  MAX_CV_IMAGE_BYTES,
} from "./cv-image";

import { createTestCvImage, createTestCvImageLifecycle } from "./testing/test-cv-image";
import { cvImage } from "./db/schema";
import { createTestKv } from "./testing/test-kv";
import { createDocumentTestContext } from "./testing/local-d1";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { publishCvDocument, saveCvDocument } from "./cv-documents";

const WEBP_BYTES = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x04, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
]);

function createDependencies() {
  return {
    bucket: {
      delete: vi.fn(),
      get: vi.fn(),
      list: vi.fn().mockResolvedValue({ objects: [] }),
      put: vi.fn().mockResolvedValue({ key: "created" }),
    },
    getPublicCv: vi.fn(),
    getSharedCv: vi.fn(),
    isActiveUser: vi.fn().mockResolvedValue(true),
    lifecycle: createTestCvImageLifecycle(),
    getImage: vi
      .fn()
      .mockImplementation(async (userId: string, imageId: string) =>
        createTestCvImage(userId, imageId),
      ),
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
      `cv-images/user-1/${id}.operation.webp`,
      expect.any(Uint8Array),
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

  it.each([undefined, "1"])(
    "bounds uploads with an absent or understated content length (%s)",
    async (declaredLength) => {
      const dependencies = createDependencies();
      const cancel = vi.fn();
      const headers = new Headers({ "content-type": "image/webp" });
      if (declaredLength) headers.set("content-length", declaredLength);
      const body = new ReadableStream<Uint8Array>({
        pull(controller) {
          controller.enqueue(new Uint8Array(256 * 1024));
        },
        cancel,
      });
      const request = new Request("https://api.working.cv/api/cv-images", {
        method: "POST",
        headers,
        body,
        duplex: "half",
      } as RequestInit);
      expect((await createCvImageHandler(dependencies)(request)).status).toBe(413);
      expect(cancel).toHaveBeenCalledOnce();
      expect(dependencies.bucket.put).not.toHaveBeenCalled();
    },
  );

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

describe("CV image authorization", () => {
  const imageId = "00000000-0000-4000-8000-000000000001";
  const token = "a".repeat(22);
  it("resolves the current share token and rejects a revoked token without reading R2", async () => {
    const dependencies = createDependencies();
    dependencies.getSharedCv.mockImplementation(async (value) =>
      value === token
        ? {
            userId: "owner",
            payload: JSON.stringify({ projects: [{ images: [{ id: imageId }] }] }),
          }
        : null,
    );
    dependencies.bucket.get.mockResolvedValue({
      body: new Blob([WEBP_BYTES]),
      httpEtag: '"etag"',
      writeHttpMetadata: (headers: Headers) => headers.set("content-type", "image/webp"),
    });
    const handler = createCvImageHandler(dependencies);
    expect(
      (await handler(new Request(`https://api.working.cv/cv-images/shared/${token}/${imageId}`)))
        .status,
    ).toBe(200);
    expect(
      (
        await handler(
          new Request(`https://api.working.cv/cv-images/shared/${"b".repeat(22)}/${imageId}`),
        )
      ).status,
    ).toBe(404);
    expect(dependencies.getPublicCv).not.toHaveBeenCalled();
    expect(dependencies.bucket.get).toHaveBeenCalledTimes(1);
  });

  it("protects media still referenced by current, published, historical or saved documents", async () => {
    const dependencies = createDependencies();
    dependencies.lifecycle.remove.mockResolvedValue(409);
    const response = await createCvImageHandler(dependencies)(
      new Request(`https://api.working.cv/api/cv-images/${imageId}`, { method: "DELETE" }),
    );
    expect(response.status).toBe(409);
    expect(dependencies.bucket.delete).not.toHaveBeenCalled();
  });
});

describe("runtime public image permissions", () => {
  let fixture: Awaited<ReturnType<typeof createDocumentTestContext>> | undefined;
  afterEach(() => fixture?.sqlite.close());
  it("requires a current share link for unlisted media and closes all paths after deletion", async () => {
    fixture = await createDocumentTestContext();
    const imageId = "00000000-0000-4000-8000-000000000001";
    await fixture.context.db.insert(cvImage).values(createTestCvImage("owner", imageId));
    await saveCvDocument(fixture.context, {
      expectedRevision: 0,
      version: 1,
      payload: JSON.stringify({
        ...createEmptyCvDocument(),
        projects: [
          {
            id: "project",
            title: "Sample",
            showInCv: true,
            images: [{ id: imageId, width: 100, height: 100 }],
          },
        ],
        projectOrder: ["project"],
      }),
    });
    await publishCvDocument(fixture.context, { expectedRevision: 1, publicUrlEnabled: false });
    const token = fixture.sqlite.prepare("SELECT share_token FROM public_cv").get()
      ?.share_token as string;
    const get = vi.fn().mockResolvedValue({
      body: new Blob([WEBP_BYTES]),
      httpEtag: '"etag"',
      writeHttpMetadata: () => undefined,
    });
    const bindings = {
      ...fixture.context.bindings,
      AVATARS: {
        get,
        put: vi.fn(),
        delete: vi.fn(),
        list: vi.fn(),
        head: vi.fn(),
        createMultipartUpload: vi.fn(),
        resumeMultipartUpload: vi.fn(),
      } satisfies R2Bucket,
    };
    const handler = createRuntimeCvImageHandler(bindings);
    const request = (path: string) =>
      handler(new Request(`https://api.working.cv/cv-images/${path}/${imageId}`));
    expect((await request("owner")).status).toBe(404);
    expect((await request(`shared/${token}`)).status).toBe(200);
    fixture.sqlite.prepare("UPDATE public_cv SET share_token = ?").run("a".repeat(22));
    expect((await request(`shared/${token}`)).status).toBe(404);
    bindings.OAUTH_KV = createTestKv("deleted");
    expect((await request(`shared/${"a".repeat(22)}`)).status).toBe(404);
    expect(get).toHaveBeenCalledTimes(1);
  });
});

describe("runtime retained image references", () => {
  it("finds historical and saved-version images beyond the first bounded page and remains owner scoped", async () => {
    const { context, sqlite } = await createDocumentTestContext();
    const historyImage = "00000000-0000-4000-8000-000000000001";
    const variantImage = "00000000-0000-4000-8000-000000000002";
    const otherImage = "00000000-0000-4000-8000-000000000003";
    const payload = (imageId?: string) =>
      JSON.stringify({ projects: imageId ? [{ images: [{ id: imageId }] }] : [] });
    const cipher = context.documentCipher;
    const [empty, historical, variant, other] = await Promise.all([
      cipher.encrypt(payload(), "owner", 1),
      cipher.encrypt(payload(historyImage), "owner", 1),
      cipher.encrypt(payload(variantImage), "owner", 1),
      cipher.encrypt(payload(otherImage), "other", 1),
    ]);
    const revision = sqlite.prepare(
      "INSERT INTO cv_document_revision (user_id,revision,payload,version,source) VALUES (?, ?, ?, 1, 'web')",
    );
    const saved = sqlite.prepare(
      "INSERT INTO cv_variant (id,user_id,name,locale,payload,version) VALUES (?, ?, 'Saved', 'en', ?, 1)",
    );
    for (let index = 1; index <= 6; index += 1) {
      revision.run("owner", index, index === 6 ? historical : empty);
      saved.run(`version-${index}`, "owner", index === 6 ? variant : empty);
    }
    revision.run("other", 1, other);
    saved.run("other-version", "other", other);
    const queries: string[] = [];
    const prepare = context.bindings.DB?.prepare.bind(context.bindings.DB);
    if (!prepare || !context.bindings.DB) throw new Error("D1 fixture is unavailable");
    vi.spyOn(context.bindings.DB, "prepare").mockImplementation((query) => {
      queries.push(query);
      return prepare(query);
    });
    const bindings = {
      ...context.bindings,
      BETTER_AUTH_SECRET: "valid-test-secret-at-least-32-characters",
      BETTER_AUTH_URL: "https://api.example.com",
      WEB_ORIGINS: "https://example.com",
      CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
      CV_DOCUMENT_KEY_V1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    };
    try {
      expect(await isRuntimeCvImageReferenced(bindings, "owner", historyImage)).toBe(true);
      expect(queries.some((query) => query.includes('from "cv_variant"'))).toBe(false);
      expect(await isRuntimeCvImageReferenced(bindings, "owner", variantImage)).toBe(true);
      expect(await isRuntimeCvImageReferenced(bindings, "owner", otherImage)).toBe(false);
      const historicalQueries = queries.filter((query) =>
        query.includes('from "cv_document_revision"'),
      );
      const variantQueries = queries.filter((query) => query.includes('from "cv_variant"'));
      expect(historicalQueries.length).toBeGreaterThan(1);
      expect(variantQueries.length).toBeGreaterThan(1);
      expect(
        [...historicalQueries, ...variantQueries].every((query) => query.includes("limit ?")),
      ).toBe(true);
    } finally {
      vi.restoreAllMocks();
      sqlite.close();
    }
  });
});

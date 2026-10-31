import { createEmptyCvDocument } from "@working-cv/cv-document";
import { beforeEach, describe, expect, it, test, vi } from "vitest";
import type { AccountExport } from "./account";
import {
  createAccountBackupStream,
  createAccountImageImportHandler,
  restoreBackupDocument,
} from "./account-backup";
import { saveCvDocument } from "./cv-documents";
import { setupDocumentTest } from "./testing/document-test";
import { createTestCvImage, createTestCvImageLifecycle } from "./testing/test-cv-image";
import { createTestR2 } from "./testing/test-r2";

vi.mock("./auth", () => ({
  getActiveSession: vi.fn(),
  isActiveUser: vi.fn().mockResolvedValue(true),
}));
vi.mock("./cv-documents", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./cv-documents")>()),
  saveCvDocument: vi.fn().mockResolvedValue({ userId: "owner" }),
}));

const IMAGE_ID = "00000000-0000-4000-8000-000000000001";
const WEBP = new Uint8Array([82, 73, 70, 70, 4, 0, 0, 0, 87, 69, 66, 80]);
const WEBP_OTHER = new Uint8Array([...WEBP, 1]);

function manifest(): AccountExport {
  return {
    account: {
      createdAt: new Date(0),
      email: "owner@example.com",
      emailVerified: true,
      image: null,
      name: "Owner",
      preferredLocale: "auto",
      updatedAt: new Date(0),
      username: "owner",
    },
    authProviders: [],
    cvDocument: { payload: createEmptyCvDocument(), revision: 3, version: 1 },
    exportedAt: new Date(0).toISOString(),
    format: "working-cv-account-export",
    history: [{ createdAt: new Date(0), revision: 2, source: "web", version: 1 }],
    images: [{ id: IMAGE_ID, size: WEBP.byteLength }],
    legalAcceptances: [],
    publicCv: null,
    savedVersions: [],
    version: 2,
  };
}

describe("streaming account backup", () => {
  it("includes document history and binary images without loading them before consumption", async () => {
    const dependencies = {
      loadAvatar: vi.fn().mockResolvedValue(null),
      loadHistory: vi.fn(async (entry) => ({ ...entry, payload: createEmptyCvDocument() })),
      loadImage: vi.fn().mockResolvedValue({
        id: IMAGE_ID,
        base64: "UklGRgQAAABXRUJQ",
        contentType: "image/webp",
        sha256: "checksum",
        size: 12,
      }),
      loadVersion: vi.fn(),
    };
    const stream = createAccountBackupStream(manifest(), dependencies);
    expect(dependencies.loadImage).not.toHaveBeenCalled();
    const backup = (await new Response(stream).json()) as Record<string, unknown>;
    expect(backup.version).toBe(2);
    expect(backup.images).toEqual([
      expect.objectContaining({ id: IMAGE_ID, base64: "UklGRgQAAABXRUJQ" }),
    ]);
    expect(backup.history).toEqual([
      expect.objectContaining({ revision: 2, payload: createEmptyCvDocument() }),
    ]);
    expect(dependencies.loadImage).toHaveBeenCalledOnce();
  });

  it("fails the download instead of presenting a backup with missing binary data", async () => {
    const stream = createAccountBackupStream(manifest(), {
      loadAvatar: async () => null,
      loadHistory: async (entry) => ({ ...entry, payload: createEmptyCvDocument() }),
      loadImage: async () => null,
      loadVersion: async (entry) => ({ ...entry, payload: createEmptyCvDocument() }),
    });
    await expect(new Response(stream).text()).rejects.toThrow("backup image is missing");
  });
});

describe("backup image restore", () => {
  function setup() {
    const bucket = {
      delete: vi.fn().mockResolvedValue(undefined),
      get: vi.fn().mockResolvedValue(null),
      list: vi.fn().mockResolvedValue({ objects: [] }),
      put: vi.fn().mockResolvedValue({ key: "created" }),
    };
    const getSession = vi.fn().mockResolvedValue({ user: { id: "owner" } });
    const accountIsActive = vi.fn().mockResolvedValue(true);
    const lifecycle = createTestCvImageLifecycle();
    const getImage = vi
      .fn<() => Promise<ReturnType<typeof createTestCvImage> | null>>()
      .mockResolvedValue(null);
    const handler = createAccountImageImportHandler({
      bucket,
      getSession,
      accountIsActive,
      lifecycle,
      getImage,
    });
    const request = (body = WEBP) =>
      handler(
        new Request(`https://api.example/api/account/import/images/${IMAGE_ID}`, {
          method: "PUT",
          headers: { "content-type": "image/webp" },
          body,
        }),
      );
    return { bucket, getSession, accountIsActive, request, lifecycle, getImage };
  }

  it("requires an active authenticated account", async () => {
    const { bucket, getSession, request } = setup();
    getSession.mockResolvedValue(null);
    expect((await request()).status).toBe(401);
    expect(bucket.put).not.toHaveBeenCalled();
  });

  it("compensates an import that finishes after account deletion", async () => {
    const { accountIsActive, lifecycle, request } = setup();
    accountIsActive.mockResolvedValue(false);
    expect((await request()).status).toBe(401);
    expect(lifecycle.abandonUpload).toHaveBeenCalledOnce();
  });

  it("restores an image only in the authenticated owner namespace without overwriting", async () => {
    const { bucket, request } = setup();
    expect((await request()).status).toBe(201);
    expect(bucket.put).toHaveBeenCalledWith(
      `cv-images/owner/${IMAGE_ID}.operation.webp`,
      WEBP,
      expect.objectContaining({
        onlyIf: { etagDoesNotMatch: "*" },
      }),
    );
  });

  it("accepts retrying an identical image without changing it", async () => {
    const { bucket, request, getImage } = setup();
    getImage.mockResolvedValue(createTestCvImage("owner", IMAGE_ID));
    bucket.get.mockResolvedValue({ arrayBuffer: async () => WEBP.buffer });
    expect((await request()).status).toBe(204);
    expect(bucket.put).not.toHaveBeenCalled();
  });

  it("refuses an existing ID with different bytes", async () => {
    const { bucket, request, getImage } = setup();
    getImage.mockResolvedValue(createTestCvImage("owner", IMAGE_ID));
    bucket.get.mockResolvedValue({ arrayBuffer: async () => WEBP_OTHER.buffer });
    expect((await request()).status).toBe(409);
    expect(bucket.put).not.toHaveBeenCalled();
  });

  it("preserves a concurrently written image with different bytes", async () => {
    const { bucket, request } = setup();
    bucket.get
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ arrayBuffer: async () => WEBP_OTHER.buffer });
    bucket.put.mockResolvedValue(null);
    expect((await request()).status).toBe(409);
  });

  it("enforces image count and byte limits", async () => {
    const { bucket, request, lifecycle } = setup();
    lifecycle.reserveUpload.mockResolvedValue(null);
    expect((await request()).status).toBe(409);
    expect(bucket.put).not.toHaveBeenCalled();
    expect((await request(new Uint8Array(750 * 1024 + 1))).status).toBe(413);
  });
});

describe("private document restore", () => {
  let fixture: Awaited<ReturnType<typeof setupDocumentTest>>;
  beforeEach(async ({ onTestFinished }) => {
    vi.clearAllMocks();
    fixture = await setupDocumentTest(onTestFinished);
  });

  test("saves a validated backup as a new private revision with conflict protection", async () => {
    const input = {
      payload: JSON.stringify(createEmptyCvDocument()),
      version: 1,
      expectedRevision: 3,
    };
    const { context: ctx } = fixture;
    ctx.bindings.AVATARS = createTestR2();
    await restoreBackupDocument(ctx, input);
    expect(saveCvDocument).toHaveBeenCalledWith(ctx, input, "backup");
  });

  test("does not write a malformed document", async () => {
    const { context: ctx } = fixture;
    await expect(
      restoreBackupDocument(ctx, { payload: "{}", version: 1, expectedRevision: 3 }),
    ).rejects.toThrow("Unsupported CV document");
    expect(saveCvDocument).not.toHaveBeenCalled();
  });

  test("requires every referenced image in the authenticated owner namespace before saving", async () => {
    const document = createEmptyCvDocument();
    document.projects.push({
      id: "project-1",
      title: "Project",
      showInCv: true,
      images: [{ id: IMAGE_ID, width: 100, height: 100 }],
    });
    document.projectOrder.push("project-1");
    const { context: ctx } = fixture;
    const bucket = createTestR2();
    const head = bucket.head;
    ctx.bindings.AVATARS = bucket;
    const input = { payload: JSON.stringify(document), version: 1, expectedRevision: 3 };
    await expect(restoreBackupDocument(ctx, input)).rejects.toThrow(
      "Upload all referenced backup images",
    );
    expect(head).not.toHaveBeenCalled();
    expect(saveCvDocument).not.toHaveBeenCalled();
  });
});

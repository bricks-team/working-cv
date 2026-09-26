import { accountBackupMaxBytes, createEmptyCvDocument } from "@working-cv/cv-document";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { parseAccountBackup, restoreBackupImages } from "./account-backup-import";

const api = vi.hoisted(() => ({ request: vi.fn(), remove: vi.fn() }));
vi.mock("~/lib/browser-api/client", () => ({
  requestBrowser: api.request,
  removeCvImage: api.remove,
}));
const imageId = "11111111-1111-4111-8111-111111111111";
const extraId = "22222222-2222-4222-8222-222222222222";
const bytes = new TextEncoder().encode("RIFF0000WEBPVP8 0000");
const file = (value: unknown) => ({
  size: JSON.stringify(value).length,
  text: async () => JSON.stringify(value),
});

async function backup() {
  const sha256 = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return {
    format: "working-cv-account-export",
    version: 2,
    cvDocument: {
      version: 1,
      payload: {
        ...createEmptyCvDocument(),
        projects: [
          {
            id: "p1",
            title: "Restored",
            showInCv: true,
            images: [{ id: imageId, width: 1, height: 1 }],
          },
        ],
        projectOrder: ["p1"],
      },
    },
    images: [imageId, extraId].map((id) => ({
      id,
      size: bytes.length,
      contentType: "image/webp",
      base64: btoa(String.fromCharCode(...bytes)),
      sha256,
    })),
  };
}

describe("account backup import", () => {
  it("accepts the full archive size supported by the server and rejects anything larger", async () => {
    const input = file(await backup());
    const restored = await parseAccountBackup({ ...input, size: accountBackupMaxBytes });
    expect(restored.images.map(({ id }) => id)).toEqual([imageId]);
    const text = vi.fn();
    await expect(parseAccountBackup({ size: accountBackupMaxBytes + 1, text })).rejects.toThrow(
      "large",
    );
    expect(text).not.toHaveBeenCalled();
  });

  beforeEach(() => {
    api.request.mockReset();
    api.remove.mockReset().mockResolvedValue(undefined);
  });

  it("validates every checksum while selecting only images referenced by the current document", async () => {
    const data = await backup();
    const parsed = await parseAccountBackup(file(data));
    expect(parsed.document.projects[0]?.title).toBe("Restored");
    expect(parsed.images.map((image) => image.id)).toEqual([imageId]);
    expect(api.request).not.toHaveBeenCalled();
    data.images[1] = {
      ...data.images[1],
      id: extraId,
      size: bytes.length,
      contentType: "image/webp",
      base64: btoa(String.fromCharCode(...bytes)),
      sha256: "0".repeat(64),
    };
    await expect(parseAccountBackup(file(data))).rejects.toThrow("checksum");
  });

  it("rejects missing media, unsupported backups, malformed documents, and oversized input", async () => {
    const data = await backup();
    await expect(parseAccountBackup(file({ ...data, images: [] }))).rejects.toThrow("missing");
    await expect(parseAccountBackup(file({ ...data, version: 1 }))).rejects.toThrow("Unsupported");
    await expect(
      parseAccountBackup(
        file({
          ...data,
          cvDocument: {
            version: 1,
            payload: { ...data.cvDocument.payload, projectOrder: ["missing"] },
          },
        }),
      ),
    ).rejects.toThrow("Malformed");
    const text = vi.fn();
    await expect(parseAccountBackup({ size: 161 * 1024 * 1024, text })).rejects.toThrow("large");
    expect(text).not.toHaveBeenCalled();
  });

  it("uploads media before restoring and cleans up only newly created media on a failed restore", async () => {
    const parsed = await parseAccountBackup(file(await backup()));
    const input = {
      ...parsed,
      images: [...parsed.images, { id: extraId, blob: new Blob([bytes]) }],
    };
    api.request
      .mockResolvedValueOnce(new Response(null, { status: 201 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const restore = vi.fn(async () => {
      expect(api.request).toHaveBeenCalledTimes(2);
      throw new Error("Conflict");
    });
    await expect(restoreBackupImages(input, restore)).rejects.toThrow("Conflict");
    expect(api.remove).toHaveBeenCalledExactlyOnceWith(imageId);
    api.request.mockResolvedValue(new Response(null, { status: 204 }));
    api.remove.mockClear();
    await restoreBackupImages(input, async () => {});
    expect(api.remove).not.toHaveBeenCalled();
  });

  it("does not replace the document when an image fails and tolerates reference-protected cleanup", async () => {
    const parsed = await parseAccountBackup(file(await backup()));
    api.request
      .mockResolvedValueOnce(new Response(null, { status: 201 }))
      .mockRejectedValueOnce(new Error("Upload failed"));
    api.remove.mockRejectedValueOnce(new Error("Still referenced"));
    const restore = vi.fn();
    await expect(
      restoreBackupImages(
        { ...parsed, images: [...parsed.images, { id: extraId, blob: new Blob([bytes]) }] },
        restore,
      ),
    ).rejects.toThrow("Upload failed");
    expect(restore).not.toHaveBeenCalled();
    expect(api.remove).toHaveBeenCalledExactlyOnceWith(imageId);
  });
});

import {
  accountBackupMaxBytes,
  cvDocumentImageIds,
  parseCvDocument,
  type CvDocument,
} from "@working-cv/cv-document";
import { removeCvImage, requestBrowser } from "~/lib/browser-api/client";

const maxImageBytes = 750 * 1024;
const imageIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export interface BackupImport {
  readonly document: CvDocument;
  readonly images: ReadonlyArray<{ readonly id: string; readonly blob: Blob }>;
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Invalid backup");
  return value as Record<string, unknown>;
}

function restoreFields(value: unknown) {
  const { format, version, cvDocument, images } = object(value);
  return { format, version, cvDocument, images };
}

export async function parseAccountBackup(file: Pick<File, "size" | "text">): Promise<BackupImport> {
  if (file.size > accountBackupMaxBytes) throw new Error("Backup is too large");
  const backup = restoreFields(JSON.parse(await file.text()));
  const stored = object(backup.cvDocument);
  if (
    backup.format !== "working-cv-account-export" ||
    backup.version !== 2 ||
    stored.version !== 1
  ) {
    throw new Error("Unsupported backup version");
  }
  const document = parseCvDocument(stored.payload);
  const referenced = cvDocumentImageIds(document);
  if (!Array.isArray(backup.images) || backup.images.length > 60)
    throw new Error("Invalid backup images");
  const images: Array<{ id: string; blob: Blob }> = [];
  const seen = new Set<string>();
  await backup.images.reduce<Promise<void>>(async (previous, value) => {
    await previous;
    const entry = object(value);
    if (
      typeof entry.id !== "string" ||
      !imageIdPattern.test(entry.id) ||
      seen.has(entry.id) ||
      entry.contentType !== "image/webp" ||
      typeof entry.base64 !== "string" ||
      entry.base64.length > Math.ceil(maxImageBytes / 3) * 4 ||
      typeof entry.sha256 !== "string" ||
      !/^[0-9a-f]{64}$/.test(entry.sha256)
    )
      throw new Error("Invalid backup image");
    seen.add(entry.id);
    const bytes = Uint8Array.from(atob(entry.base64), (character) => character.charCodeAt(0));
    if (
      bytes.length < 12 ||
      bytes.length > maxImageBytes ||
      bytes.length !== entry.size ||
      String.fromCharCode(...bytes.subarray(0, 4)) !== "RIFF" ||
      String.fromCharCode(...bytes.subarray(8, 12)) !== "WEBP"
    )
      throw new Error("Invalid WebP image");
    const digest = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))]
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
    if (digest !== entry.sha256) throw new Error("Backup image checksum mismatch");
    if (referenced.has(entry.id))
      images.push({ id: entry.id, blob: new Blob([bytes], { type: "image/webp" }) });
  }, Promise.resolve());
  if ([...referenced].some((id) => !seen.has(id))) throw new Error("Backup image is missing");
  return { document, images };
}

export async function restoreBackupImages(
  backup: BackupImport,
  restoreDocument: () => Promise<void>,
): Promise<void> {
  const created: string[] = [];
  try {
    await backup.images.reduce<Promise<void>>(async (previous, image) => {
      await previous;
      const response = await requestBrowser(`/api/account/import/images/${image.id}`, {
        method: "PUT",
        headers: { "content-type": "image/webp" },
        body: image.blob,
      });
      if (response.status === 201) created.push(image.id);
    }, Promise.resolve());
    await restoreDocument();
  } catch (error) {
    await Promise.allSettled(created.map((id) => removeCvImage(id)));
    throw error;
  }
}

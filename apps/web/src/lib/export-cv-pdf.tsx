import { plainDateTimeISO } from "temporal-polyfill/fns/Now";
import type { Record as LocalDateTime } from "temporal-polyfill/fns/PlainDateTime";
import type { CvPdfData } from "./render-cv-pdf";
import { downloadBlob } from "./download-blob";
import { getLocale } from "~/paraglide/runtime";

export type { CvPdfData } from "./render-cv-pdf";

function safeFilename(value: string) {
  return (
    value
      .replace(/[\\/:*?"<>|]/g, "-")
      .replace(/\s+/g, " ")
      .trim() || "CV"
  );
}

function formatTimestamp(value: LocalDateTime) {
  return [value.year, value.month, value.day, value.hour, value.minute, value.second]
    .map((part, index) =>
      index === 0 ? String(part).padStart(4, "0") : String(part).padStart(2, "0"),
    )
    .join("");
}

export class PdfAvatarError extends Error {}

async function loadPdfAvatar(avatarUrl: string, signal: AbortSignal) {
  const response = await fetch(avatarUrl, { credentials: "omit", signal });
  if (!response.ok) throw new Error(`Avatar request failed with status ${response.status}`);
  const canvas = globalThis.document.createElement("canvas");
  const bitmap = await createImageBitmap(await response.blob());
  try {
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Avatar conversion context is unavailable");
    context.drawImage(bitmap, 0, 0);
  } finally {
    bitmap.close();
  }
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (png) => (png?.size ? resolve(png) : reject(new Error("Avatar conversion failed"))),
      "image/png",
    );
  });
}

let cachedPdfAvatar: { readonly promise: Promise<Blob>; readonly url: string } | undefined;

async function resolvePdfAvatar(avatarUrl: string | undefined) {
  if (!avatarUrl) return undefined;
  if (cachedPdfAvatar?.url === avatarUrl) return cachedPdfAvatar.promise;
  const signal = AbortSignal.timeout(12_000);
  const promise = Promise.race([
    loadPdfAvatar(avatarUrl, signal),
    new Promise<never>((_, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    }),
  ]).catch((cause) => {
    if (cachedPdfAvatar?.promise === promise) cachedPdfAvatar = undefined;
    throw new PdfAvatarError("Failed to prepare the selected profile image", { cause });
  });
  cachedPdfAvatar = { promise, url: avatarUrl };
  return promise;
}

type CvPdfExportResult = "cancelled" | "downloaded" | "shared";

function isAppleTouchDevice() {
  const { maxTouchPoints, platform, userAgent } = globalThis.navigator;
  return /iPad|iPhone|iPod/.test(userAgent) || (platform === "MacIntel" && maxTouchPoints > 1);
}

async function sharePdf(blob: Blob, filename: string): Promise<CvPdfExportResult | undefined> {
  if (!isAppleTouchDevice() || !globalThis.navigator.share || !globalThis.navigator.canShare) {
    return undefined;
  }

  try {
    const file = new File([blob], filename, { type: "application/pdf" });
    if (!globalThis.navigator.canShare({ files: [file] })) return undefined;
    await globalThis.navigator.share({ files: [file], title: filename });
    return "shared";
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    return undefined;
  }
}

export async function exportCvPdf(data: CvPdfData, now = plainDateTimeISO()) {
  const locale = getLocale();
  const avatar = await resolvePdfAvatar(data.avatarUrl);
  const worker = new Worker(new URL("./export-cv-pdf-worker.ts", import.meta.url), {
    type: "module",
  });
  let blob: Blob;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    blob = await new Promise<Blob>((resolve, reject) => {
      timeout = setTimeout(() => reject(new Error("PDF rendering timed out")), 60_000);
      worker.addEventListener("message", ({ data: response }: MessageEvent<Blob | string>) => {
        if (typeof response === "string") reject(new Error(response));
        else resolve(response);
      });
      worker.addEventListener("error", (event) => reject(new Error(event.message)));
      worker.addEventListener("messageerror", () => reject(new Error("Invalid PDF response")));
      worker.postMessage({ data, avatar, locale }, []);
    });
  } finally {
    clearTimeout(timeout);
    worker.terminate();
  }
  const filename = `${safeFilename(data.username)}-working.cv-${formatTimestamp(now)}.pdf`;
  const shareResult = await sharePdf(blob, filename);
  if (shareResult) return shareResult;

  downloadBlob(blob, filename);
  return "downloaded";
}

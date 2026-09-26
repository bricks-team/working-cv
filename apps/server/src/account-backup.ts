import { and, eq } from "drizzle-orm";
import { cvDocumentImageIds } from "@working-cv/cv-document";
import { getActiveSession, isActiveUser } from "./auth";
import type { AccountExport } from "./account";
import {
  avatarObjectKey,
  isSupportedAvatarContentType,
  matchesImageSignature,
} from "./avatar-shared";
import { createCvDocumentCipher } from "./cv-document-crypto";
import { parseDocumentPayload, requireDocumentOwner, saveCvDocument } from "./cv-documents";
import { MAX_CV_IMAGE_BYTES } from "./cv-image";
import { getDb } from "./db";
import { cvDocumentRevision, cvVariant } from "./db/schema";
import {
  cvDocumentKeyringFromEnv,
  parseServerEnv,
  requireAvatarBucket,
  type ServerBindings,
} from "./env";
import type { GraphQLContext } from "./graphql/context";
import { validationError } from "./graphql/inputs";
import { readBoundedBytes, RequestBodyTooLargeError } from "./request-body";
import { createGuardedMediaBucket } from "./media-write";

const IMPORT_IMAGE_ROUTE =
  /^\/api\/account\/import\/images\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/;
const IMAGE_KEY = /\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\.webp$/;
const MAX_ACCOUNT_IMAGES = 60;

export interface BackupImage {
  base64: string;
  contentType: string;
  sha256: string;
  id?: string;
  size: number;
}

function imageKey(userId: string, imageId: string) {
  return `cv-images/${userId}/${imageId}.webp`;
}

async function sha256(bytes: Uint8Array<ArrayBuffer>) {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function toBase64(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export async function listAccountImages(
  bucket: Pick<R2Bucket, "list">,
  userId: string,
  cursor?: string,
): Promise<Array<{ id: string; size: number }>> {
  const page = await bucket.list({ cursor, prefix: `cv-images/${userId}/`, limit: 1000 });
  const images = page.objects.flatMap(({ key, size }) => {
    const id = IMAGE_KEY.exec(key)?.[1];
    return id ? [{ id, size }] : [];
  });
  return page.truncated
    ? [...images, ...(await listAccountImages(bucket, userId, page.cursor))]
    : images;
}

async function exportImage(
  bucket: Pick<R2Bucket, "get">,
  key: string,
  id?: string,
): Promise<BackupImage | null> {
  const object = await bucket.get(key);
  if (!object) return null;
  const bytes = new Uint8Array(await object.arrayBuffer());
  const contentType = object.httpMetadata?.contentType ?? "image/webp";
  if (!isSupportedAvatarContentType(contentType) || !matchesImageSignature(bytes, contentType)) {
    throw new Error("Stored backup image is invalid");
  }
  return {
    base64: toBase64(bytes),
    contentType,
    id,
    sha256: await sha256(bytes),
    size: bytes.byteLength,
  };
}

interface BackupStreamDependencies {
  loadAvatar: () => Promise<BackupImage | null>;
  loadHistory: (entry: AccountExport["history"][number]) => Promise<unknown>;
  loadImage: (imageId: string) => Promise<BackupImage | null>;
  loadVersion: (entry: AccountExport["savedVersions"][number]) => Promise<unknown>;
}

async function* serializeArray<T>(
  entries: readonly T[],
  load: (entry: T) => Promise<unknown>,
  index = 0,
): AsyncGenerator<string> {
  const entry = entries[index];
  if (entry === undefined) return;
  yield `${index ? "," : ""}${JSON.stringify(await load(entry))}`;
  yield* serializeArray(entries, load, index + 1);
}

/** Each document and image is loaded only when the download consumer requests the next chunk. */
export function createAccountBackupStream(
  data: AccountExport,
  dependencies: BackupStreamDependencies,
) {
  async function* chunks() {
    const { history, images, savedVersions, ...metadata } = data;
    yield `${JSON.stringify(metadata).slice(0, -1)},"history":[`;
    yield* serializeArray(history, dependencies.loadHistory);
    yield '],"savedVersions":[';
    yield* serializeArray(savedVersions, dependencies.loadVersion);
    yield '],"images":[';
    yield* serializeArray(images, async (entry) => {
      const image = await dependencies.loadImage(entry.id);
      if (!image) throw new Error("A backup image is missing");
      return image;
    });
    yield `],"avatar":${JSON.stringify(await dependencies.loadAvatar())}}`;
  }
  const iterator = chunks();
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const next = await iterator.next();
      if (next.done) controller.close();
      else controller.enqueue(encoder.encode(next.value));
    },
    async cancel() {
      await iterator.return();
    },
  });
}

export function createRuntimeAccountBackupStream(
  bindings: ServerBindings,
  userId: string,
  data: AccountExport,
) {
  const database = getDb(bindings.DB);
  const bucket = requireAvatarBucket(bindings.AVATARS);
  const cipher = createCvDocumentCipher(cvDocumentKeyringFromEnv(parseServerEnv(bindings)));
  return createAccountBackupStream(data, {
    loadAvatar: () => exportImage(bucket, avatarObjectKey(userId)),
    loadImage: (imageId) => exportImage(bucket, imageKey(userId, imageId), imageId),
    loadHistory: async (entry) => {
      const [stored] = await database
        .select({ payload: cvDocumentRevision.payload, version: cvDocumentRevision.version })
        .from(cvDocumentRevision)
        .where(
          and(
            eq(cvDocumentRevision.userId, userId),
            eq(cvDocumentRevision.revision, entry.revision),
          ),
        )
        .limit(1);
      if (!stored) throw new Error("A backup revision is missing");
      return {
        ...entry,
        payload: parseDocumentPayload(
          await (await cipher).decrypt(stored.payload, userId, stored.version),
          stored.version,
        ),
      };
    },
    loadVersion: async (entry) => {
      const [stored] = await database
        .select({ payload: cvVariant.payload, version: cvVariant.version })
        .from(cvVariant)
        .where(and(eq(cvVariant.userId, userId), eq(cvVariant.id, entry.id)))
        .limit(1);
      if (!stored) throw new Error("A saved backup version is missing");
      return {
        ...entry,
        payload: parseDocumentPayload(
          await (await cipher).decrypt(stored.payload, userId, stored.version),
          stored.version,
        ),
      };
    },
  });
}

interface ImageImportDependencies {
  bucket: Pick<R2Bucket, "get" | "list" | "put" | "delete">;
  accountIsActive: (userId: string) => Promise<boolean>;
  getSession: (headers: Headers) => Promise<{ user: { id: string } } | null>;
}

export function createAccountImageImportHandler({
  bucket,
  getSession,
  accountIsActive,
}: ImageImportDependencies) {
  return async (request: Request): Promise<Response> => {
    const imageId = IMPORT_IMAGE_ROUTE.exec(new URL(request.url).pathname)?.[1];
    if (!imageId) return new Response("Not Found", { status: 404 });
    if (request.method !== "PUT")
      return new Response("Method Not Allowed", { status: 405, headers: { allow: "PUT" } });
    const session = await getSession(request.headers);
    if (!session) return new Response("Unauthorized", { status: 401 });
    if (request.headers.get("content-type")?.split(";", 1)[0]?.trim() !== "image/webp") {
      return new Response("Expected WebP image", { status: 415 });
    }
    let bytes: Uint8Array<ArrayBuffer>;
    try {
      bytes = await readBoundedBytes(request, MAX_CV_IMAGE_BYTES);
    } catch (error) {
      return new Response("Invalid image size", {
        status: error instanceof RequestBodyTooLargeError ? 413 : 400,
      });
    }
    if (!matchesImageSignature(bytes, "image/webp"))
      return new Response("Invalid WebP image", { status: 415 });
    const digest = await sha256(bytes);
    const key = imageKey(session.user.id, imageId);
    const existing = await bucket.get(key);
    if (existing) {
      const existingDigest = await sha256(new Uint8Array(await existing.arrayBuffer()));
      return new Response(null, { status: existingDigest === digest ? 204 : 409 });
    }
    const images = await bucket.list({
      limit: MAX_ACCOUNT_IMAGES,
      prefix: `cv-images/${session.user.id}/`,
    });
    if (images.objects.length >= MAX_ACCOUNT_IMAGES)
      return new Response("CV image limit reached", { status: 409 });
    const created = await bucket.put(key, bytes, {
      onlyIf: { etagDoesNotMatch: "*" },
      httpMetadata: {
        contentType: "image/webp",
        cacheControl: "public, max-age=0, must-revalidate",
      },
    });
    if (!created) {
      const concurrent = await bucket.get(key);
      if (
        !concurrent ||
        (await sha256(new Uint8Array(await concurrent.arrayBuffer()))) !== digest
      ) {
        return new Response("An image with this ID already exists", { status: 409 });
      }
    }
    if (!(await accountIsActive(session.user.id))) {
      await bucket.delete(key);
      return new Response("Account is unavailable", { status: 401 });
    }
    return new Response(null, { status: created ? 201 : 204 });
  };
}

export function createRuntimeAccountImageImportHandler(bindings: ServerBindings) {
  return createAccountImageImportHandler({
    accountIsActive: (userId) => isActiveUser(bindings, userId),
    bucket: createGuardedMediaBucket(bindings, (userId) => isActiveUser(bindings, userId)),
    getSession: (headers) => getActiveSession(bindings, headers),
  });
}

export async function restoreBackupDocument(
  ctx: GraphQLContext,
  input: { payload: string; version: number; expectedRevision: number },
) {
  const userId = requireDocumentOwner(ctx);
  const document = parseDocumentPayload(input.payload, input.version);
  if (!(await isActiveUser(ctx.bindings, userId))) throw validationError("Account is unavailable");
  const bucket = requireAvatarBucket(ctx.bindings.AVATARS);
  const objects = await Promise.all(
    [...cvDocumentImageIds(document)].map((imageId) => bucket.head(imageKey(userId, imageId))),
  );
  if (objects.some((object) => !object))
    throw validationError("Upload all referenced backup images before restoring this document");
  return saveCvDocument(ctx, input, "backup");
}

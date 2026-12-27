import { ownerData } from "~/db/owner-data";
import { and, eq, sql } from "drizzle-orm";
import {
  accountBackupMaxBytes,
  cvDocumentImageIds,
  type CvDocument,
} from "@working-cv/cv-document";
import { getActiveSession, isActiveUser } from "~/auth/auth";
import type { AccountExport, AccountExportSnapshot } from "./handler";
import { getManagedAvatarObjectKey, isSupportedAvatarContentType } from "~/media/avatar/shared";
import { matchesImageSignature } from "~/media/image-signature";
import { createCvDocumentCipher } from "~/cv/document-crypto";
import { parseDocumentPayload, saveCvDocument } from "~/cv/documents";
import { MAX_CV_IMAGE_BYTES, createRuntimeCvImageLifecycle } from "~/media/cv-image/handler";
import { getCvImage, type CvImageLifecycle, type CvImageRecord } from "~/media/cv-image/lifecycle";
import { getDb } from "~/db/index";
import { cvDocumentRevision, cvVariant } from "~/db/schema";
import {
  cvDocumentKeyringFromEnv,
  parseServerEnv,
  requireAvatarBucket,
  type ServerBindings,
  type ServerEnv,
} from "~/platform/env";
import type { GraphQLContext } from "~/graphql/context";
import { validationError } from "~/graphql/inputs";
import { readBoundedBytes, RequestBodyTooLargeError } from "~/platform/http/request-body";
import { createGuardedMediaBucket } from "~/media/write-service";

const IMPORT_IMAGE_ROUTE =
  /^\/api\/account\/import\/images\/(?<imageId>[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/;
const READ_BATCH_SIZE = 5;

export interface BackupImage {
  base64: string;
  contentType: string;
  sha256: string;
  id?: string;
  size: number;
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
  loadHistory: (entry: AccountExport["history"][number]) => Promise<{ payload: CvDocument }>;
  loadImage: (imageId: string) => Promise<BackupImage | null>;
  loadVersion: (entry: AccountExport["savedVersions"][number]) => Promise<{ payload: CvDocument }>;
}

async function* serializeArray<T>(
  entries: readonly T[],
  load: (entry: T) => Promise<unknown>,
): AsyncGenerator<string> {
  for (let start = 0; start < entries.length; start += READ_BATCH_SIZE) {
    yield Promise.all(entries.slice(start, start + READ_BATCH_SIZE).map(load)).then(
      (values) => (start ? "," : "") + JSON.stringify(values).slice(1, -1),
    );
  }
}

export function createAccountBackupStream(
  data: AccountExport,
  dependencies: BackupStreamDependencies,
) {
  async function* chunks() {
    const { history, images, savedVersions, ...metadata } = data;
    yield `${JSON.stringify(metadata).slice(0, -1)},"history":[`;
    const imageIds = new Set(images.map(({ id }) => id));
    function rememberImages(document: CvDocument) {
      for (const id of cvDocumentImageIds(document)) imageIds.add(id);
    }
    if (data.cvDocument) rememberImages(data.cvDocument.payload);
    if (data.publicCv) rememberImages(data.publicCv.payload);
    yield* serializeArray(history, async (entry) => {
      const document = await dependencies.loadHistory(entry);
      rememberImages(document.payload);
      return document;
    });
    yield '],"savedVersions":[';
    yield* serializeArray(savedVersions, async (entry) => {
      const document = await dependencies.loadVersion(entry);
      rememberImages(document.payload);
      return document;
    });
    yield '],"images":[';
    yield* serializeArray([...imageIds], async (id) => {
      const image = await dependencies.loadImage(id);
      if (!image) throw new Error("A backup image is missing");
      return image;
    });
    yield `],"avatar":${JSON.stringify(await dependencies.loadAvatar())}}`;
  }
  const iterator = chunks();
  const encoder = new TextEncoder();
  let bytesWritten = 0;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const next = await iterator.next();
      if (next.done) controller.close();
      else {
        const bytes = encoder.encode(next.value);
        bytesWritten += bytes.byteLength;
        if (bytesWritten > accountBackupMaxBytes)
          throw new Error("Account backup exceeds its size limit");
        controller.enqueue(bytes);
      }
    },
    async cancel() {
      await iterator.return();
    },
  });
}

export function createBackupDecryptor(env: ServerEnv, userId: string) {
  let cipher: ReturnType<typeof createCvDocumentCipher> | undefined;
  return async (stored: { payload: string; version: number }) => {
    cipher ??= createCvDocumentCipher(cvDocumentKeyringFromEnv(env));
    return parseDocumentPayload(
      await (await cipher).decrypt(stored.payload, userId, stored.version),
      stored.version,
    );
  };
}

export function createRuntimeAccountBackupStream(
  bindings: ServerBindings,
  userId: string,
  snapshot: AccountExportSnapshot,
) {
  const { data, imageKeys, payloadNonces } = snapshot;
  const database = getDb(bindings.DB);
  const bucket = requireAvatarBucket(bindings.AVATARS);
  const env = parseServerEnv(bindings);
  const decrypt = createBackupDecryptor(env, userId);
  return createAccountBackupStream(data, {
    loadAvatar: async () => {
      const key = getManagedAvatarObjectKey(data.account.image, userId, env.BETTER_AUTH_URL);
      if (!key) return null;
      const avatar = await exportImage(bucket, key);
      if (!avatar) throw new Error("A backup avatar is missing");
      return avatar;
    },
    loadImage: (imageId) => {
      const key = imageKeys.get(imageId);
      if (!key) throw new Error("A backup document references an image missing from its snapshot");
      return exportImage(bucket, key, imageId);
    },
    loadHistory: async (entry) => {
      const [stored] = await database
        .select({ payload: cvDocumentRevision.payload, version: cvDocumentRevision.version })
        .from(cvDocumentRevision)
        .where(
          and(
            eq(cvDocumentRevision.userId, userId),
            eq(cvDocumentRevision.revision, entry.revision),
            eq(
              sql<string>`json_extract(${cvDocumentRevision.payload}, '$.nonce')`,
              payloadNonces.get("revision:" + entry.revision) ?? "",
            ),
          ),
        )
        .limit(1);
      if (!stored) throw new Error("A backup revision is missing");
      return {
        ...entry,
        payload: await decrypt(stored),
      };
    },
    loadVersion: async (entry) => {
      const [stored] = await database
        .select({ payload: cvVariant.payload, version: cvVariant.version })
        .from(cvVariant)
        .where(
          and(
            eq(cvVariant.userId, userId),
            eq(cvVariant.id, entry.id),
            eq(
              sql<string>`json_extract(${cvVariant.payload}, '$.nonce')`,
              payloadNonces.get("version:" + entry.id) ?? "",
            ),
          ),
        )
        .limit(1);
      if (!stored) throw new Error("A saved backup version is missing");
      return {
        ...entry,
        payload: await decrypt(stored),
      };
    },
  });
}

interface ImageImportDependencies {
  bucket: Pick<R2Bucket, "get" | "list" | "put" | "delete">;
  accountIsActive: (userId: string) => Promise<boolean>;
  getSession: (headers: Headers) => Promise<{ user: { id: string } } | null>;
  lifecycle: CvImageLifecycle;
  getImage: (userId: string, imageId: string) => Promise<CvImageRecord | null>;
}

export function createAccountImageImportHandler({
  bucket,
  getSession,
  accountIsActive,
  lifecycle,
  getImage,
}: ImageImportDependencies) {
  return async (request: Request): Promise<Response> => {
    const imageId = IMPORT_IMAGE_ROUTE.exec(new URL(request.url).pathname)?.groups?.imageId;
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
    const registered = await getImage(session.user.id, imageId);
    if (registered) {
      if (registered.state !== "ready")
        return new Response("Image operation is in progress", { status: 409 });
      const existing = await bucket.get(registered.objectKey);
      if (!existing) return new Response("Stored image is unavailable", { status: 409 });
      const existingDigest = await sha256(new Uint8Array(await existing.arrayBuffer()));
      return new Response(null, { status: existingDigest === digest ? 204 : 409 });
    }
    const image = await lifecycle.reserveUpload(session.user.id, imageId);
    if (!image)
      return new Response("CV image limit reached or image operation is in progress", {
        status: 409,
      });
    try {
      const created = await bucket.put(image.objectKey, bytes, {
        onlyIf: { etagDoesNotMatch: "*" },
        httpMetadata: {
          contentType: "image/webp",
          cacheControl: "public, max-age=0, must-revalidate",
        },
      });
      if (!(await accountIsActive(session.user.id))) {
        await lifecycle.abandonUpload(image);
        return new Response("Account is unavailable", { status: 401 });
      }
      if (!created || !(await lifecycle.completeUpload(image))) {
        await lifecycle.abandonUpload(image);
        return new Response("Account or image is unavailable", { status: 409 });
      }
      return new Response(null, { status: 201 });
    } catch (error) {
      await lifecycle.abandonUpload(image);
      throw error;
    }
  };
}

export function createRuntimeAccountImageImportHandler(bindings: ServerBindings) {
  return createAccountImageImportHandler({
    accountIsActive: (userId) => isActiveUser(bindings, userId),
    bucket: createGuardedMediaBucket(bindings, (userId) => isActiveUser(bindings, userId)),
    getSession: (headers) => getActiveSession(bindings, headers),
    lifecycle: createRuntimeCvImageLifecycle(bindings),
    getImage: (userId, imageId) => getCvImage(getDb(bindings.DB), userId, imageId),
  });
}

export async function restoreBackupDocument(
  ctx: GraphQLContext,
  input: { payload: string; version: number; expectedRevision: number },
) {
  const data = ownerData(ctx);
  const { userId } = data;
  const document = parseDocumentPayload(input.payload, input.version);
  if (!(await isActiveUser(ctx.bindings, userId))) throw validationError("Account is unavailable");
  const bucket = requireAvatarBucket(ctx.bindings.AVATARS);
  const objects = await Promise.all(
    [...cvDocumentImageIds(document)].map(async (imageId) => {
      const image = await data.readableImage(imageId);
      return image ? bucket.head(image.objectKey) : null;
    }),
  );
  if (objects.some((object) => !object))
    throw validationError("Upload all referenced backup images before restoring this document");
  return saveCvDocument(ctx, input, "backup");
}

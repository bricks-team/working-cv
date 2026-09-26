import { and, asc, eq, gt, isNull } from "drizzle-orm";
import { isAccountDeletionRecorded } from "./account-deletion-ledger";
import { getActiveSession, isActiveUser } from "./auth";
import { createGuardedMediaBucket } from "./media-write";
import { readBoundedBytes, RequestBodyTooLargeError } from "./request-body";
import { createCvDocumentCipher } from "./cv-document-crypto";
import { isShareToken } from "./share-token";
import { matchesImageSignature } from "./avatar-shared";
import { getDb } from "./db";
import { cvDocument, cvDocumentRevision, cvVariant, publicCv, user } from "./db/schema";
import {
  cvDocumentKeyringFromEnv,
  parseServerEnv,
  requireAvatarBucket,
  type ServerBindings,
} from "./env";
import {
  createCvImageLifecycle,
  getReadableCvImage,
  type CvImageLifecycle,
  type CvImageRecord,
} from "./cv-image-lifecycle";

const MAX_CV_IMAGE_BYTES = 750 * 1024;
const PRIVATE_ROUTE_PATTERN =
  /^\/api\/cv-images\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/;
const PUBLIC_ROUTE_PATTERN =
  /^\/cv-images\/([^/]+)\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/;
const SHARED_ROUTE_PATTERN = /^\/cv-images\/shared\/([^/]+)\/([0-9a-f-]{36})$/;
const PUBLIC_CACHE_CONTROL = "public, max-age=0, must-revalidate";

interface CvImageSession {
  user: { id: string };
}

interface CvImageHandlerDependencies {
  isActiveUser: (userId: string) => Promise<boolean>;
  bucket: Pick<R2Bucket, "delete" | "get" | "list" | "put">;
  getPublicCv: (username: string) => Promise<{ payload: string; userId: string } | null>;
  getSharedCv: (token: string) => Promise<{ payload: string; userId: string } | null>;
  lifecycle: CvImageLifecycle;
  getImage: (userId: string, imageId: string) => Promise<CvImageRecord | null>;
  getSession: (headers: Headers) => Promise<CvImageSession | null>;
}

function payloadReferencesImage(payload: string, imageId: string) {
  try {
    const value = JSON.parse(payload) as {
      positions?: Array<{ images?: Array<{ id?: unknown }> }>;
      projects?: Array<{ images?: Array<{ id?: unknown }> }>;
    };
    return [...(value.positions ?? []), ...(value.projects ?? [])].some((item) =>
      item.images?.some((image) => image.id === imageId),
    );
  } catch {
    return false;
  }
}

function imageResponse(object: R2ObjectBody, cacheControl: string) {
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("access-control-allow-origin", "*");
  headers.set("cache-control", cacheControl);
  headers.set("etag", object.httpEtag);
  headers.set("x-content-type-options", "nosniff");
  return new Response(object.body, { headers });
}

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export function createCvImageHandler({
  isActiveUser: accountIsActive,
  bucket,
  getPublicCv,
  getSharedCv,
  lifecycle,
  getImage,
  getSession,
}: CvImageHandlerDependencies) {
  return async function handleCvImage(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const publicMatch = PUBLIC_ROUTE_PATTERN.exec(url.pathname);
    const sharedMatch = SHARED_ROUTE_PATTERN.exec(url.pathname);
    if (request.method === "GET" && (publicMatch || sharedMatch)) {
      const username = publicMatch?.[1] ?? sharedMatch?.[1];
      const imageId = publicMatch?.[2] ?? sharedMatch?.[2];
      if (!username || !imageId) return new Response("Not Found", { status: 404 });
      const cv = sharedMatch
        ? isShareToken(username)
          ? await getSharedCv(username)
          : null
        : await getPublicCv(decodeURIComponent(username));
      if (!cv || !payloadReferencesImage(cv.payload, imageId)) {
        return new Response("Not Found", { status: 404 });
      }
      const image = await getImage(cv.userId, imageId);
      const object = image ? await bucket.get(image.objectKey) : null;
      return object
        ? imageResponse(object, PUBLIC_CACHE_CONTROL)
        : new Response("Not Found", { status: 404 });
    }

    if (url.pathname !== "/api/cv-images" && !PRIVATE_ROUTE_PATTERN.test(url.pathname)) {
      return new Response("Not Found", { status: 404 });
    }
    const session = await getSession(request.headers);
    if (!session) return jsonError("Authentication required", 401);

    if (request.method === "POST" && url.pathname === "/api/cv-images") {
      const contentType = request.headers.get("content-type")?.split(";", 1)[0]?.trim();
      if (contentType !== "image/webp") return jsonError("CV images must be WebP", 415);
      const declaredLength = Number(request.headers.get("content-length"));
      if (Number.isFinite(declaredLength) && declaredLength > MAX_CV_IMAGE_BYTES) {
        return jsonError("CV images must be 750 KB or smaller", 413);
      }
      let body: Uint8Array<ArrayBuffer>;
      try {
        body = await readBoundedBytes(request, MAX_CV_IMAGE_BYTES);
      } catch (error) {
        return jsonError(
          "Invalid CV image size",
          error instanceof RequestBodyTooLargeError ? 413 : 400,
        );
      }
      if (body.byteLength === 0 || body.byteLength > MAX_CV_IMAGE_BYTES) {
        return jsonError(
          "CV images must be between 1 byte and 750 KB",
          body.byteLength ? 413 : 400,
        );
      }
      if (!matchesImageSignature(body, "image/webp")) {
        return jsonError("CV image content is not WebP", 415);
      }
      const id = crypto.randomUUID();
      const image = await lifecycle.reserveUpload(session.user.id, id);
      if (!image) return jsonError("CV image limit reached or account is unavailable", 409);
      try {
        const created = await bucket.put(image.objectKey, body, {
          onlyIf: { etagDoesNotMatch: "*" },
          httpMetadata: { cacheControl: PUBLIC_CACHE_CONTROL, contentType: "image/webp" },
        });
        if (!created) {
          await lifecycle.abandonUpload(image);
          return jsonError("Image storage is unavailable", 409);
        }
        if (!(await accountIsActive(session.user.id)) || !(await lifecycle.completeUpload(image))) {
          await lifecycle.abandonUpload(image);
          return jsonError("Account or image is unavailable", 401);
        }
        return Response.json({ id }, { status: 201 });
      } catch (error) {
        await lifecycle.abandonUpload(image);
        throw error;
      }
    }

    const privateMatch = PRIVATE_ROUTE_PATTERN.exec(url.pathname);
    const imageId = privateMatch?.[1];
    if (!imageId) return new Response("Method Not Allowed", { status: 405 });
    if (request.method === "GET") {
      const image = await getImage(session.user.id, imageId);
      const object = image ? await bucket.get(image.objectKey) : null;
      return object
        ? imageResponse(object, "private, no-cache")
        : new Response("Not Found", { status: 404 });
    }
    if (request.method === "DELETE") {
      const status = await lifecycle.remove(session.user.id, imageId);
      return status === 409
        ? jsonError("The image is retained by a document or another operation", 409)
        : new Response(null, { status });
    }
    return new Response("Method Not Allowed", { status: 405 });
  };
}

export function createRuntimeCvImageHandler(bindings: ServerBindings) {
  const database = getDb(bindings.DB);
  return createCvImageHandler({
    isActiveUser: (userId) => isActiveUser(bindings, userId),
    bucket: createGuardedMediaBucket(bindings, (userId) => isActiveUser(bindings, userId)),
    getPublicCv: async (username) => {
      const [result] = await database
        .select({ payload: publicCv.payload, userId: user.id })
        .from(user)
        .innerJoin(publicCv, eq(publicCv.userId, user.id))
        .where(
          and(
            eq(user.username, username),
            eq(publicCv.publicUrlEnabled, true),
            isNull(user.deletionRequestedAt),
          ),
        )
        .limit(1);
      return result && !(await isAccountDeletionRecorded(bindings, result.userId)) ? result : null;
    },
    getSharedCv: async (token) => {
      const [result] = await database
        .select({ payload: publicCv.payload, userId: user.id })
        .from(user)
        .innerJoin(publicCv, eq(publicCv.userId, user.id))
        .where(and(eq(publicCv.shareToken, token), isNull(user.deletionRequestedAt)))
        .limit(1);
      return result && !(await isAccountDeletionRecorded(bindings, result.userId)) ? result : null;
    },
    lifecycle: createRuntimeCvImageLifecycle(bindings),
    getImage: (userId, imageId) => getReadableCvImage(database, userId, imageId),
    getSession: async (headers) => {
      const session = await getActiveSession(bindings, headers);
      return session ? { user: { id: session.user.id } } : null;
    },
  });
}

export function createRuntimeCvImageLifecycle(bindings: ServerBindings) {
  return createCvImageLifecycle({
    db: getDb(bindings.DB),
    bucket: requireAvatarBucket(bindings.AVATARS),
    isImageReferenced: (userId, imageId) => isRuntimeCvImageReferenced(bindings, userId, imageId),
  });
}

export async function isRuntimeCvImageReferenced(
  bindings: ServerBindings,
  userId: string,
  imageId: string,
) {
  const database = getDb(bindings.DB);
  const [snapshot] = await database
    .select({ payload: publicCv.payload })
    .from(publicCv)
    .where(eq(publicCv.userId, userId))
    .limit(1);
  if (snapshot && payloadReferencesImage(snapshot.payload, imageId)) return true;

  const cipher = await createCvDocumentCipher(cvDocumentKeyringFromEnv(parseServerEnv(bindings)));
  async function documentsReferenceImage(
    documents: readonly { payload: string; version: number }[],
    index = 0,
  ): Promise<boolean> {
    const document = documents[index];
    if (!document) return false;
    if (
      payloadReferencesImage(
        await cipher.decrypt(document.payload, userId, document.version),
        imageId,
      )
    )
      return true;
    return documentsReferenceImage(documents, index + 1);
  }

  const current = await database
    .select({ payload: cvDocument.payload, version: cvDocument.version })
    .from(cvDocument)
    .where(eq(cvDocument.userId, userId))
    .limit(1);
  if (await documentsReferenceImage(current)) return true;

  const batchSize = 5;
  async function revisionsReferenceImage(after?: number): Promise<boolean> {
    const batch = await database
      .select({
        payload: cvDocumentRevision.payload,
        version: cvDocumentRevision.version,
        revision: cvDocumentRevision.revision,
      })
      .from(cvDocumentRevision)
      .where(
        and(
          eq(cvDocumentRevision.userId, userId),
          after === undefined ? undefined : gt(cvDocumentRevision.revision, after),
        ),
      )
      .orderBy(asc(cvDocumentRevision.revision))
      .limit(batchSize);
    if (await documentsReferenceImage(batch)) return true;
    const last = batch.at(-1);
    return batch.length === batchSize && last ? revisionsReferenceImage(last.revision) : false;
  }
  if (await revisionsReferenceImage()) return true;

  async function variantsReferenceImage(after?: string): Promise<boolean> {
    const batch = await database
      .select({ payload: cvVariant.payload, version: cvVariant.version, id: cvVariant.id })
      .from(cvVariant)
      .where(
        and(
          eq(cvVariant.userId, userId),
          after === undefined ? undefined : gt(cvVariant.id, after),
        ),
      )
      .orderBy(asc(cvVariant.id))
      .limit(batchSize);
    if (await documentsReferenceImage(batch)) return true;
    const last = batch.at(-1);
    return batch.length === batchSize && last ? variantsReferenceImage(last.id) : false;
  }
  return variantsReferenceImage();
}

export { MAX_CV_IMAGE_BYTES };

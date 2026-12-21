import { and, asc, eq, gt, isNull } from "drizzle-orm";
import { cvDocumentImageIds, parseCvDocumentPayload } from "@working-cv/cv-document";
import { normalizeUsername } from "@working-cv/username";
import { isAccountDeletionRecorded } from "~/account/deletion-ledger";
import { getActiveSession, isActiveUser } from "~/auth/auth";
import { createGuardedMediaBucket } from "~/media/write-service";
import { readBoundedBytes, RequestBodyTooLargeError } from "~/platform/http/request-body";
import { createCvDocumentCipher } from "~/cv/document-crypto";
import { isShareToken } from "~/cv/share-token";
import { matchesImageSignature } from "~/media/image-signature";
import { getDb } from "~/db/index";
import { cvDocument, cvDocumentRevision, cvVariant, publicCv, user } from "~/db/schema";
import {
  cvDocumentKeyringFromEnv,
  parseServerEnv,
  requireAvatarBucket,
  type ServerBindings,
} from "~/platform/env";
import {
  createCvImageLifecycle,
  getReadableCvImage,
  type CvImageLifecycle,
  type CvImageRecord,
} from "./lifecycle";

const MAX_CV_IMAGE_BYTES = 750 * 1024;
const PRIVATE_ROUTE_PATTERN =
  /^\/api\/cv-images\/(?<imageId>[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/;
const PUBLIC_ROUTE_PATTERN =
  /^\/cv-images\/(?<sharePrefix>shared\/)?(?<identifier>[^/]+)\/(?<imageId>[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/;
const PUBLIC_CACHE_CONTROL = "public, max-age=0, must-revalidate";

interface CvImageSession {
  user: { id: string };
}

type PublishedImageSource = Pick<typeof publicCv.$inferSelect, "payload" | "userId" | "version">;

interface CvImageHandlerDependencies {
  isActiveUser: (userId: string) => Promise<boolean>;
  bucket: Pick<R2Bucket, "get" | "put">;
  getPublicCv: (username: string) => Promise<PublishedImageSource | null>;
  getSharedCv: (token: string) => Promise<PublishedImageSource | null>;
  lifecycle: CvImageLifecycle;
  getImage: (userId: string, imageId: string) => Promise<CvImageRecord | null>;
  getSession: (headers: Headers) => Promise<CvImageSession | null>;
}

function payloadReferencesImage(payload: string, version: number, imageId: string) {
  return cvDocumentImageIds(parseCvDocumentPayload(payload, version)).has(imageId);
}

function imageNotFound() {
  return new Response("Not Found", { status: 404 });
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
    const route = PUBLIC_ROUTE_PATTERN.exec(url.pathname)?.groups;
    if (request.method === "GET" && route?.identifier && route.imageId) {
      let identifier: string;
      try {
        identifier = route.sharePrefix ? route.identifier : decodeURIComponent(route.identifier);
      } catch {
        return imageNotFound();
      }
      let cv;
      if (route.sharePrefix) cv = isShareToken(identifier) ? await getSharedCv(identifier) : null;
      else cv = await getPublicCv(normalizeUsername(identifier));
      if (!cv) return imageNotFound();
      try {
        if (!payloadReferencesImage(cv.payload, cv.version, route.imageId)) return imageNotFound();
      } catch {
        return imageNotFound();
      }
      const image = await getImage(cv.userId, route.imageId);
      const object = image ? await bucket.get(image.objectKey) : null;
      return object ? imageResponse(object, PUBLIC_CACHE_CONTROL) : imageNotFound();
    }

    const imageId = PRIVATE_ROUTE_PATTERN.exec(url.pathname)?.groups?.imageId;
    if (url.pathname !== "/api/cv-images" && !imageId) {
      return imageNotFound();
    }
    const session = await getSession(request.headers);
    if (!session) return jsonError("Authentication required", 401);

    if (
      (request.method === "POST" && url.pathname === "/api/cv-images") ||
      (request.method === "PUT" && imageId)
    ) {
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
      const id = imageId ?? crypto.randomUUID();
      const image = await lifecycle.reserveUpload(
        session.user.id,
        id,
        imageId
          ? btoa(
              String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256", body))),
            )
          : undefined,
      );
      if (!image) return jsonError("CV image conflict, limit reached or account unavailable", 409);
      if (image.state === "ready") {
        return (await accountIsActive(session.user.id))
          ? Response.json({ id })
          : jsonError("Account is unavailable", 401);
      }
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

    if (!imageId) return new Response("Method Not Allowed", { status: 405 });
    if (request.method === "GET") {
      const image = await getImage(session.user.id, imageId);
      const object = image ? await bucket.get(image.objectKey) : null;
      return object ? imageResponse(object, "private, no-cache") : imageNotFound();
    }
    if (request.method === "DELETE") {
      const status = await lifecycle.remove(session.user.id, imageId);
      if (status === 409) return jsonError("Another image operation is in progress", status);
      if (status === 202) return Response.json({ removed: false, pending: true }, { status });
      return new Response(null, { status });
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
        .select({ payload: publicCv.payload, userId: user.id, version: publicCv.version })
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
        .select({ payload: publicCv.payload, userId: user.id, version: publicCv.version })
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
    .select({ payload: publicCv.payload, version: publicCv.version })
    .from(publicCv)
    .where(eq(publicCv.userId, userId))
    .limit(1);
  if (snapshot && payloadReferencesImage(snapshot.payload, snapshot.version, imageId)) return true;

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
        document.version,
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

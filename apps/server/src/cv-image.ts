import { eq } from "drizzle-orm";
import { getAuth } from "./auth";
import { matchesImageSignature } from "./avatar-shared";
import { getDb } from "./db";
import { publicCv, user } from "./db/schema";
import { requireAvatarBucket, type ServerBindings } from "./env";

const MAX_CV_IMAGE_BYTES = 750 * 1024;
const MAX_CV_IMAGES_PER_USER = 60;
const PRIVATE_ROUTE_PATTERN =
  /^\/api\/cv-images\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/;
const PUBLIC_ROUTE_PATTERN =
  /^\/cv-images\/([^/]+)\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/;
const PUBLIC_CACHE_CONTROL = "public, max-age=0, must-revalidate";

interface CvImageSession {
  user: { id: string };
}

interface CvImageHandlerDependencies {
  bucket: Pick<R2Bucket, "delete" | "get" | "list" | "put">;
  getPublicCv: (username: string) => Promise<{ payload: string; userId: string } | null>;
  getSession: (headers: Headers) => Promise<CvImageSession | null>;
}

function imageKey(userId: string, imageId: string) {
  return `cv-images/${userId}/${imageId}.webp`;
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
  bucket,
  getPublicCv,
  getSession,
}: CvImageHandlerDependencies) {
  return async function handleCvImage(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const publicMatch = PUBLIC_ROUTE_PATTERN.exec(url.pathname);
    if (request.method === "GET" && publicMatch) {
      const username = publicMatch[1];
      const imageId = publicMatch[2];
      if (!username || !imageId) return new Response("Not Found", { status: 404 });
      const cv = await getPublicCv(decodeURIComponent(username));
      if (!cv || !payloadReferencesImage(cv.payload, imageId)) {
        return new Response("Not Found", { status: 404 });
      }
      const object = await bucket.get(imageKey(cv.userId, imageId));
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
      const existing = await bucket.list({
        limit: MAX_CV_IMAGES_PER_USER,
        prefix: `cv-images/${session.user.id}/`,
      });
      if (existing.objects.length >= MAX_CV_IMAGES_PER_USER) {
        return jsonError("CV image limit reached", 409);
      }
      const body = await request.arrayBuffer();
      if (body.byteLength === 0 || body.byteLength > MAX_CV_IMAGE_BYTES) {
        return jsonError(
          "CV images must be between 1 byte and 750 KB",
          body.byteLength ? 413 : 400,
        );
      }
      if (!matchesImageSignature(new Uint8Array(body), "image/webp")) {
        return jsonError("CV image content is not WebP", 415);
      }
      const id = crypto.randomUUID();
      await bucket.put(imageKey(session.user.id, id), body, {
        httpMetadata: { cacheControl: PUBLIC_CACHE_CONTROL, contentType: "image/webp" },
      });
      return Response.json({ id }, { status: 201 });
    }

    const privateMatch = PRIVATE_ROUTE_PATTERN.exec(url.pathname);
    const imageId = privateMatch?.[1];
    if (!imageId) return new Response("Method Not Allowed", { status: 405 });
    const key = imageKey(session.user.id, imageId);
    if (request.method === "GET") {
      const object = await bucket.get(key);
      return object
        ? imageResponse(object, "private, no-cache")
        : new Response("Not Found", { status: 404 });
    }
    if (request.method === "DELETE") {
      await bucket.delete(key);
      return new Response(null, { status: 204 });
    }
    return new Response("Method Not Allowed", { status: 405 });
  };
}

export function createRuntimeCvImageHandler(bindings: ServerBindings) {
  const database = getDb(bindings.DB);
  return createCvImageHandler({
    bucket: requireAvatarBucket(bindings.AVATARS),
    getPublicCv: async (username) => {
      const [result] = await database
        .select({ payload: publicCv.payload, userId: user.id })
        .from(user)
        .innerJoin(publicCv, eq(publicCv.userId, user.id))
        .where(eq(user.username, username))
        .limit(1);
      return result ?? null;
    },
    getSession: async (headers) => {
      const session = await (await getAuth(bindings)).api.getSession({ headers });
      return session ? { user: { id: session.user.id } } : null;
    },
  });
}

export { MAX_CV_IMAGE_BYTES };

import { eq } from "drizzle-orm";
import { getAuth } from "./auth";
import { getDb } from "./db";
import { user } from "./db/schema";
import { requireAvatarBucket, type ServerBindings } from "./env";

const MAX_AVATAR_BYTES = 1024 * 1024;
const AVATAR_ROUTE_PATTERN = /^\/api\/avatars\/([^/]+)$/;
const SUPPORTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

interface AvatarSession {
  user: { id: string };
}

interface AvatarHandlerDependencies {
  bucket: Pick<R2Bucket, "delete" | "get" | "put">;
  getSession: (headers: Headers) => Promise<AvatarSession | null>;
  updateAvatarUrl: (userId: string, avatarUrl: string | null) => Promise<void>;
}

function avatarObjectKey(userId: string) {
  return `avatars/${userId}`;
}

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

function matchesImageSignature(bytes: Uint8Array, contentType: string) {
  if (contentType === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (contentType === "image/png") {
    const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return signature.every((value, index) => bytes[index] === value);
  }
  return (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  );
}

async function requireSession(
  request: Request,
  getSession: AvatarHandlerDependencies["getSession"],
) {
  const session = await getSession(request.headers);
  return session ?? jsonError("Authentication required", 401);
}

export function createAvatarHandler({
  bucket,
  getSession,
  updateAvatarUrl,
}: AvatarHandlerDependencies) {
  return async function handleAvatar(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "GET") {
      const match = AVATAR_ROUTE_PATTERN.exec(url.pathname);
      if (!match) return new Response("Not Found", { status: 404 });
      const userId = match[1];
      if (!userId) return new Response("Not Found", { status: 404 });

      const object = await bucket.get(avatarObjectKey(decodeURIComponent(userId)));
      if (!object) return new Response("Not Found", { status: 404 });

      const headers = new Headers();
      object.writeHttpMetadata(headers);
      headers.set("access-control-allow-origin", "*");
      headers.set("cache-control", "public, max-age=31536000, immutable");
      headers.set("etag", object.httpEtag);
      return new Response(object.body, { headers });
    }

    if (url.pathname !== "/api/avatar") {
      return new Response("Not Found", { status: 404 });
    }

    const session = await requireSession(request, getSession);
    if (session instanceof Response) return session;

    if (request.method === "DELETE") {
      await updateAvatarUrl(session.user.id, null);
      await bucket.delete(avatarObjectKey(session.user.id));
      return new Response(null, { status: 204 });
    }

    if (request.method !== "PUT") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const declaredLength = Number(request.headers.get("content-length"));
    if (Number.isFinite(declaredLength) && declaredLength > MAX_AVATAR_BYTES) {
      return jsonError("Avatar must be 1 MB or smaller", 413);
    }

    const contentType = request.headers.get("content-type")?.split(";", 1)[0]?.trim();
    if (!contentType || !SUPPORTED_IMAGE_TYPES.has(contentType)) {
      return jsonError("Avatar must be a PNG, JPEG, or WebP image", 415);
    }

    const body = await request.arrayBuffer();
    if (body.byteLength === 0 || body.byteLength > MAX_AVATAR_BYTES) {
      return jsonError("Avatar must be between 1 byte and 1 MB", body.byteLength === 0 ? 400 : 413);
    }
    if (!matchesImageSignature(new Uint8Array(body), contentType)) {
      return jsonError("Avatar content does not match its image type", 415);
    }

    const key = avatarObjectKey(session.user.id);
    await bucket.put(key, body, {
      httpMetadata: {
        cacheControl: "public, max-age=31536000, immutable",
        contentType,
      },
    });

    const avatarUrl = new URL(`/api/avatars/${encodeURIComponent(session.user.id)}`, request.url);
    avatarUrl.searchParams.set("v", crypto.randomUUID());
    await updateAvatarUrl(session.user.id, avatarUrl.toString());
    return Response.json({ url: avatarUrl.toString() });
  };
}

export function createRuntimeAvatarHandler(bindings: ServerBindings) {
  const database = getDb(bindings.DB);
  return createAvatarHandler({
    bucket: requireAvatarBucket(bindings.AVATARS),
    getSession: async (headers) => {
      const session = await (await getAuth(bindings)).api.getSession({ headers });
      return session ? { user: { id: session.user.id } } : null;
    },
    updateAvatarUrl: async (userId, avatarUrl) => {
      await database
        .update(user)
        .set({ image: avatarUrl, updatedAt: new Date() })
        .where(eq(user.id, userId));
    },
  });
}

import { eq } from "drizzle-orm";
import { getActiveSession, isActiveUser } from "./auth";
import {
  avatarObjectKey,
  buildManagedAvatarUrl,
  isSupportedAvatarContentType,
  matchesImageSignature,
  MAX_AVATAR_BYTES,
  PUBLIC_AVATAR_CACHE_CONTROL,
} from "./avatar-shared";
import { getDb } from "./db";
import { user } from "./db/schema";
import type { ServerBindings } from "./env";
import { createGuardedMediaBucket } from "./media-write";
import { readBoundedBytes, RequestBodyTooLargeError } from "./request-body";

const AVATAR_ROUTE_PATTERN = /^\/avatars\/([^/]+)$/;
interface AvatarSession {
  user: { id: string };
}

interface AvatarHandlerDependencies {
  accountIsActive: (userId: string) => Promise<boolean>;
  bucket: Pick<R2Bucket, "delete" | "get" | "put">;
  getSession: (headers: Headers) => Promise<AvatarSession | null>;
  updateAvatarUrl: (userId: string, avatarUrl: string | null) => Promise<void>;
}

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

async function requireSession(
  request: Request,
  getSession: AvatarHandlerDependencies["getSession"],
) {
  const session = await getSession(request.headers);
  return session ?? jsonError("Authentication required", 401);
}

export function createAvatarHandler({
  accountIsActive,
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
      if (!(await accountIsActive(decodeURIComponent(userId)))) {
        return new Response("Not Found", { status: 404 });
      }

      const object = await bucket.get(avatarObjectKey(decodeURIComponent(userId)));
      if (!object) return new Response("Not Found", { status: 404 });

      const headers = new Headers();
      object.writeHttpMetadata(headers);
      headers.set("access-control-allow-origin", "*");
      headers.set("cache-control", PUBLIC_AVATAR_CACHE_CONTROL);
      headers.set("etag", object.httpEtag);
      headers.set("x-content-type-options", "nosniff");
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
    if (!contentType || !isSupportedAvatarContentType(contentType)) {
      return jsonError("Avatar must be a PNG, JPEG, or WebP image", 415);
    }

    let body: Uint8Array<ArrayBuffer>;
    try {
      body = await readBoundedBytes(request, MAX_AVATAR_BYTES);
    } catch (error) {
      return jsonError(
        "Avatar must be between 1 byte and 1 MB",
        error instanceof RequestBodyTooLargeError ? 413 : 400,
      );
    }
    if (body.byteLength === 0 || body.byteLength > MAX_AVATAR_BYTES) {
      return jsonError("Avatar must be between 1 byte and 1 MB", body.byteLength === 0 ? 400 : 413);
    }
    if (!matchesImageSignature(body, contentType)) {
      return jsonError("Avatar content does not match its image type", 415);
    }

    const key = avatarObjectKey(session.user.id);
    await bucket.put(key, body, {
      httpMetadata: {
        cacheControl: PUBLIC_AVATAR_CACHE_CONTROL,
        contentType,
      },
    });
    if (!(await accountIsActive(session.user.id))) {
      await bucket.delete(key);
      return jsonError("Account is unavailable", 401);
    }

    const avatarUrl = buildManagedAvatarUrl(url.origin, session.user.id);
    await updateAvatarUrl(session.user.id, avatarUrl);
    return Response.json({ url: avatarUrl });
  };
}

export function createRuntimeAvatarHandler(bindings: ServerBindings) {
  const database = getDb(bindings.DB);
  return createAvatarHandler({
    accountIsActive: (userId) => isActiveUser(bindings, userId),
    bucket: createGuardedMediaBucket(bindings, (userId) => isActiveUser(bindings, userId)),
    getSession: async (headers) => {
      const session = await getActiveSession(bindings, headers);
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

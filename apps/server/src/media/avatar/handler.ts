import { getActiveSession, isActiveUser } from "~/auth/auth";
import {
  avatarObjectKeyFromUrl,
  avatarOwnerFromPath,
  isSupportedAvatarContentType,
  MAX_AVATAR_BYTES,
  PUBLIC_AVATAR_CACHE_CONTROL,
} from "./shared";
import { matchesImageSignature } from "~/media/image-signature";
import { createRuntimeAvatarLifecycle, type AvatarLifecycle } from "./lifecycle";
import { requireAvatarBucket, type ServerBindings } from "~/platform/env";
import { readBoundedBytes, RequestBodyTooLargeError } from "~/platform/http/request-body";

interface AvatarSession {
  user: { id: string };
}

interface AvatarHandlerDependencies {
  accountIsActive: (userId: string) => Promise<boolean>;
  bucket: Pick<R2Bucket, "delete" | "get" | "put">;
  getSession: (headers: Headers) => Promise<AvatarSession | null>;
  lifecycle: AvatarLifecycle;
  source: "browser" | "mcp";
}

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export function createAvatarHandler({
  accountIsActive,
  bucket,
  getSession,
  lifecycle,
  source,
}: AvatarHandlerDependencies) {
  return async function handleAvatar(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "GET") {
      const ownerId = avatarOwnerFromPath(url.pathname);
      if (!ownerId || !(await accountIsActive(ownerId))) {
        return new Response("Not Found", { status: 404 });
      }

      const key = avatarObjectKeyFromUrl(request.url, ownerId);
      if (!key || !(await lifecycle.isReadable(ownerId, key)))
        return new Response("Not Found", { status: 404 });
      const object = await bucket.get(key);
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

    const session = await getSession(request.headers);
    if (!session) return jsonError("Authentication required", 401);

    if (request.method !== "PUT" && request.method !== "DELETE") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    let expectedImage: string | null;
    if (source === "mcp") {
      const owner = await lifecycle.getCurrent(session.user.id);
      if (!owner) return jsonError("Account is unavailable", 401);
      expectedImage = owner.image;
    } else {
      const expected = request.headers.get("x-expected-avatar");
      if (!expected) return jsonError("Expected avatar is required", 428);
      try {
        expectedImage = expected === "none" ? null : decodeURIComponent(expected);
      } catch {
        return jsonError("Invalid expected avatar", 400);
      }
    }

    const conflict = async () => {
      if (source === "mcp") return jsonError("Avatar changed; reload and try again", 409);
      const owner = await lifecycle.getCurrent(session.user.id);
      if (!owner) return jsonError("Account is unavailable", 401);
      if (owner.image === expectedImage) return jsonError("Could not update avatar", 503);
      return Response.json(
        { error: "Avatar changed", url: owner.image },
        { headers: { "cache-control": "private, no-store" }, status: 409 },
      );
    };

    if (request.method === "DELETE") {
      return (await lifecycle.remove(session.user.id, expectedImage))
        ? new Response(null, { status: 204 })
        : conflict();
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
    if (body.byteLength === 0) return jsonError("Avatar must be between 1 byte and 1 MB", 400);
    if (!matchesImageSignature(body, contentType)) {
      return jsonError("Avatar content does not match its image type", 415);
    }

    const avatarUrl = await lifecycle.replace(session.user.id, expectedImage, body, contentType);
    return avatarUrl ? Response.json({ url: avatarUrl }) : conflict();
  };
}

export function createRuntimeAvatarHandler(bindings: ServerBindings) {
  return createAvatarHandler({
    source: "browser",
    accountIsActive: (userId) => isActiveUser(bindings, userId),
    bucket: requireAvatarBucket(bindings.AVATARS),
    lifecycle: createRuntimeAvatarLifecycle(bindings, (userId) => isActiveUser(bindings, userId)),
    getSession: async (headers) => {
      const session = await getActiveSession(bindings, headers);
      return session ? { user: { id: session.user.id } } : null;
    },
  });
}

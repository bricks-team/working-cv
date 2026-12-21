import { createCvDocumentCipher } from "../../src/cv/document-crypto";
import { isCvImageObjectKey } from "../../src/media/cv-image/key";
import type { ServerBindings } from "../../src/platform/env";
import { readBoundedBody } from "../../src/platform/http/request-body";
import { dataVerificationRequest, verificationCursorMaxLength } from "./data-verification-protocol";
import { verifyStoredAvatars } from "./verify-stored-avatars";
import { verifyStoredDocuments } from "./verify-stored-documents";

interface RegisteredImage {
  userId: string;
  imageId: string;
  objectKey: string;
  state: string;
  ownerId: string | null;
  deletionRequestedAt: number | null;
}

const imageSelect =
  "SELECT cv_image.user_id AS userId, image_id AS imageId, object_key AS objectKey, state, user.id AS ownerId, user.deletion_requested_at AS deletionRequestedAt FROM cv_image LEFT JOIN user ON user.id = cv_image.user_id";

function assertRegistered(image: RegisteredImage | null) {
  if (
    image?.state !== "ready" ||
    image.ownerId !== image.userId ||
    image.deletionRequestedAt !== null ||
    !isCvImageObjectKey(image.userId, image.imageId, image.objectKey)
  )
    throw new Error("Invalid image registry entry");
  return image;
}

export function createDataVerificationWorker({
  authorizationDigest,
  expiresAt,
  now = Date.now,
}: {
  authorizationDigest: string;
  expiresAt: number;
  now?: () => number;
}) {
  if (!/^[a-f0-9]{64}$/.test(authorizationDigest) || !Number.isSafeInteger(expiresAt))
    throw new Error("Invalid verification session");
  const assertActive = () => {
    if (now() >= expiresAt) throw new Error("Verification session expired");
  };
  return {
    async fetch(request: Request, bindings: ServerBindings) {
      const token = request.headers.get("authorization")?.slice(7);
      if (
        request.method !== "POST" ||
        new URL(request.url).pathname !== "/__verify-data" ||
        !request.headers.get("authorization")?.startsWith("Bearer ") ||
        !token ||
        token.length > 512
      )
        return new Response(null, { status: 404 });
      const digest = new Uint8Array(
        await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)),
      );
      let mismatch = 0;
      for (let index = 0; index < digest.length; index += 1)
        mismatch |=
          (digest[index] ?? 0) ^
          Number.parseInt(authorizationDigest.slice(index * 2, index * 2 + 2), 16);
      if (mismatch) return new Response(null, { status: 404 });
      if (now() >= expiresAt) return new Response(null, { status: 410 });
      const headers = { "cache-control": "private, no-store" };
      try {
        const { target, cursor } = dataVerificationRequest.parse(
          JSON.parse(await readBoundedBody(request, 8192)),
        );
        assertActive();
        const database = bindings.DB;
        const bucket = bindings.AVATARS;
        if (!database || !bucket) throw new Error("Data bindings are unavailable");
        let result: { count: number; cursor: string; done: boolean };
        if (
          target === "avatar_references" ||
          target === "avatar_registry" ||
          target === "avatar_objects"
        ) {
          result = await verifyStoredAvatars({
            database,
            bucket,
            authOrigin:
              typeof bindings.BETTER_AUTH_URL === "string" ? bindings.BETTER_AUTH_URL : "",
            target,
            cursor,
            assertActive,
          });
        } else if (target === "image_objects") {
          const page = await bucket.list({
            prefix: "cv-images/",
            limit: 100,
            cursor: cursor || undefined,
          });
          await page.objects.reduce<Promise<void>>(async (previous, object) => {
            await previous;
            assertActive();
            assertRegistered(
              await database
                .prepare(imageSelect + " WHERE object_key = ?")
                .bind(object.key)
                .first<RegisteredImage>(),
            );
          }, Promise.resolve());
          result = {
            count: page.objects.length,
            cursor: page.truncated ? page.cursor : cursor,
            done: !page.truncated,
          };
        } else if (target === "image_registry") {
          const page = await database
            .prepare(imageSelect + " WHERE object_key > ? ORDER BY object_key LIMIT 100")
            .bind(cursor)
            .all<RegisteredImage>();
          if (!page.success) throw new Error("Image registry query failed");
          await page.results.reduce<Promise<void>>(async (previous, entry) => {
            await previous;
            assertActive();
            const image = assertRegistered(entry);
            if (!(await bucket.head(image.objectKey)))
              throw new Error("Registered image is unavailable");
          }, Promise.resolve());
          result = {
            count: page.results.length,
            cursor: page.results.at(-1)?.objectKey ?? cursor,
            done: page.results.length < 100,
          };
        } else {
          const cipher = await createCvDocumentCipher({
            activeKeyId: bindings.CV_DOCUMENT_ACTIVE_KEY_ID ?? "",
            keys: Object.fromEntries(
              Array.from({ length: 8 }, (_, index) => {
                const value = bindings[`CV_DOCUMENT_KEY_V${index + 1}`];
                return [`v${index + 1}`, typeof value === "string" ? value : undefined];
              }),
            ),
          });
          result = await verifyStoredDocuments({
            database,
            cipher,
            assertActive,
            target,
            cursor,
            async verifyImage(userId, imageId) {
              const image = assertRegistered(
                await database
                  .prepare(imageSelect + " WHERE cv_image.user_id = ? AND image_id = ?")
                  .bind(userId, imageId)
                  .first<RegisteredImage>(),
              );
              if (!(await bucket.head(image.objectKey)))
                throw new Error("Referenced image is unavailable");
            },
          });
        }
        assertActive();
        if (
          result.cursor.length > verificationCursorMaxLength ||
          (!result.done && (!result.cursor || result.cursor === cursor))
        )
          throw new Error("Verification cursor did not advance");
        return Response.json({ status: "verified", target, ...result }, { headers });
      } catch {
        return Response.json(
          { status: "failed", reason: "Stored documents, images, or encryption keys are invalid" },
          { status: now() >= expiresAt ? 410 : 409, headers },
        );
      }
    },
  };
}

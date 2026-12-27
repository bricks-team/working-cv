import { createCvDocumentCipher, type CvDocumentCipher } from "~/cv/document-crypto";
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "~/db/index";
import { avatarObject, cvImage } from "~/db/schema";
import { parseAvatarObjectKey } from "~/media/avatar/shared";
import {
  cvDocumentKeyringFromEnv,
  parseServerEnv,
  requireAvatarBucket,
  type ServerBindings,
} from "~/platform/env";

const JOURNAL_PREFIX = "working-cv:media-write:";
const SETTLED_PREFIX = "working-cv:media-write-settled:";
const CLEANUP_CURSOR_KEY = "working-cv:media-write-cursor";
const JOURNAL_VERSION = 1;
const INTERRUPTED_WRITE_AGE_MS = 24 * 60 * 60 * 1000;
export const OAUTH_STATE_WRITE_PREFIX = "working-cv:oauth-state-write:";

interface MediaWriteIntent {
  userId: string;
  objectKey: string;
  createdAt: string;
}

interface MediaWriteDependencies {
  journal: Pick<KVNamespace, "delete" | "get" | "list" | "put">;
  cipher: Promise<CvDocumentCipher>;
  shouldKeepObject: (userId: string, objectKey: string) => Promise<boolean>;
  deleteObject: (key: string) => Promise<void>;
}

function parseIntent(payload: string): MediaWriteIntent {
  const parsed: unknown = JSON.parse(payload);
  if (
    !parsed ||
    typeof parsed !== "object" ||
    !("userId" in parsed) ||
    !("objectKey" in parsed) ||
    !("createdAt" in parsed) ||
    typeof parsed.userId !== "string" ||
    typeof parsed.objectKey !== "string" ||
    typeof parsed.createdAt !== "string"
  )
    throw new Error("Invalid media cleanup journal");
  return { userId: parsed.userId, objectKey: parsed.objectKey, createdAt: parsed.createdAt };
}

export function createMediaWriteService({
  journal,
  cipher,
  shouldKeepObject,
  deleteObject,
}: MediaWriteDependencies) {
  async function clear(id: string) {
    await journal.delete(`${JOURNAL_PREFIX}${id}`);
    await journal.delete(`${SETTLED_PREFIX}${id}`);
  }

  return {
    async write<T>(userId: string, objectKey: string, put: () => Promise<T>): Promise<T> {
      const id = crypto.randomUUID();
      const intent: MediaWriteIntent = { userId, objectKey, createdAt: new Date().toISOString() };
      await journal.put(
        `${JOURNAL_PREFIX}${id}`,
        await (await cipher).encrypt(JSON.stringify(intent), `media-write:${id}`, JOURNAL_VERSION),
      );
      try {
        return await put();
      } finally {
        await journal.put(`${SETTLED_PREFIX}${id}`, "1");
        if (!(await shouldKeepObject(userId, objectKey))) await deleteObject(objectKey);
        await clear(id);
      }
    },
    async resume(): Promise<void> {
      const cursor = (await journal.get(CLEANUP_CURSOR_KEY)) ?? undefined;
      const page = await journal.list({ prefix: JOURNAL_PREFIX, cursor, limit: 25 });
      let failed = false;
      await page.keys.reduce<Promise<void>>(async (previous, { name }) => {
        await previous;
        try {
          const id = name.slice(JOURNAL_PREFIX.length);
          const stored = await journal.get(name);
          if (!stored) return;
          const intent = parseIntent(
            await (await cipher).decrypt(stored, `media-write:${id}`, JOURNAL_VERSION),
          );

          const endedBeforeCleanup =
            Date.parse(intent.createdAt) < Date.now() - INTERRUPTED_WRITE_AGE_MS ||
            (await journal.get(`${SETTLED_PREFIX}${id}`));
          if (!(await shouldKeepObject(intent.userId, intent.objectKey)))
            await deleteObject(intent.objectKey);
          if (endedBeforeCleanup) await clear(id);
        } catch {
          failed = true;
        }
      }, Promise.resolve());
      if (page.list_complete) await journal.delete(CLEANUP_CURSOR_KEY);
      else await journal.put(CLEANUP_CURSOR_KEY, page.cursor);
      if (failed) throw new Error("Media cleanup is incomplete");
    },
  };
}

export function createRuntimeMediaWriteService(
  bindings: ServerBindings,
  accountIsActive: (userId: string) => Promise<boolean>,
) {
  const namespace = bindings.OAUTH_KV;
  if (!namespace) throw new Error("Media cleanup journal is unavailable");
  const bucket = requireAvatarBucket(bindings.AVATARS);
  return createMediaWriteService({
    journal: namespace,
    cipher: createCvDocumentCipher(cvDocumentKeyringFromEnv(parseServerEnv(bindings))),
    shouldKeepObject: async (userId, objectKey) => {
      if (!(await accountIsActive(userId))) return false;
      if (objectKey.startsWith("avatars/")) {
        const [avatar] = await getDb(bindings.DB)
          .select({ objectKey: avatarObject.objectKey })
          .from(avatarObject)
          .where(
            and(
              eq(avatarObject.userId, userId),
              eq(avatarObject.objectKey, objectKey),
              inArray(avatarObject.state, ["uploading", "ready"]),
            ),
          )
          .limit(1);
        return Boolean(avatar);
      }
      if (!objectKey.startsWith("cv-images/")) return true;
      const [registered] = await getDb(bindings.DB)
        .select({ imageId: cvImage.imageId })
        .from(cvImage)
        .where(
          and(
            eq(cvImage.userId, userId),
            eq(cvImage.objectKey, objectKey),
            inArray(cvImage.state, ["uploading", "ready", "checking"]),
          ),
        )
        .limit(1);
      return Boolean(registered);
    },
    deleteObject: (key) => {
      if (key.startsWith(OAUTH_STATE_WRITE_PREFIX))
        return namespace.delete(key.slice(OAUTH_STATE_WRITE_PREFIX.length));
      return key.startsWith("working-cv:oauth-usage:") ? namespace.delete(key) : bucket.delete(key);
    },
  });
}

export function createGuardedMediaBucket(
  bindings: ServerBindings,
  accountIsActive: (userId: string) => Promise<boolean>,
) {
  const bucket = requireAvatarBucket(bindings.AVATARS);
  return new Proxy(bucket, {
    get(target, property) {
      if (property === "put")
        return (key: string, value: Parameters<R2Bucket["put"]>[1], options?: R2PutOptions) => {
          const userId =
            parseAvatarObjectKey(key)?.userId ??
            /^cv-images\/(?<userId>[^/]+)\/[^/]+\.webp$/.exec(key)?.groups?.userId;
          if (!userId) throw new Error("Invalid account media key");
          return createRuntimeMediaWriteService(bindings, accountIsActive).write(userId, key, () =>
            target.put(key, value, options),
          );
        };
      const value = Reflect.get(target, property);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

import { and, asc, eq, inArray, isNull, lte, or, sql } from "drizzle-orm";
import {
  avatarObjectKey,
  buildManagedAvatarUrl,
  PUBLIC_AVATAR_CACHE_CONTROL,
} from "./avatar-shared";
import { getDb, type Database } from "./db";
import { avatarObject, user } from "./db/schema";
import { parseServerEnv, type ServerBindings } from "./env";
import { createGuardedMediaBucket } from "./media-write";

const INTERRUPTED_UPLOAD_MS = 15 * 60 * 1000;
type AvatarObject = typeof avatarObject.$inferSelect;
interface AvatarLifecycleDependencies {
  db: Database;
  bucket: Pick<R2Bucket, "delete" | "put">;
  accountIsActive: (userId: string) => Promise<boolean>;
  authOrigin: string;
  now?: () => Date;
}

const activeOwner = (userId: string, expectedImage: string | null) =>
  and(
    eq(user.id, userId),
    isNull(user.deletionRequestedAt),
    expectedImage === null ? isNull(user.image) : eq(user.image, expectedImage),
  );

export function createAvatarLifecycle({
  db,
  bucket,
  accountIsActive,
  authOrigin,
  now = () => new Date(),
}: AvatarLifecycleDependencies) {
  const referenced = sql`EXISTS (SELECT 1 FROM ${user} WHERE ${user.id} = ${avatarObject.userId} AND ${user.image} = ${avatarObject.avatarUrl} AND ${user.deletionRequestedAt} IS NULL)`;
  async function finishDeletion(avatar: AvatarObject) {
    await bucket.delete(avatar.objectKey);
    await db
      .delete(avatarObject)
      .where(and(eq(avatarObject.objectKey, avatar.objectKey), eq(avatarObject.state, "deleting")));
  }
  async function discard(avatar: AvatarObject) {
    const [removed] = await db
      .update(avatarObject)
      .set({ state: "deleting", updatedAt: now() })
      .where(and(eq(avatarObject.objectKey, avatar.objectKey), eq(avatarObject.state, "uploading")))
      .returning();
    if (removed) await finishDeletion(removed);
  }
  async function cleanupOwner(userId: string) {
    const obsolete = await db
      .select()
      .from(avatarObject)
      .where(and(eq(avatarObject.userId, userId), eq(avatarObject.state, "deleting")))
      .orderBy(asc(avatarObject.updatedAt), asc(avatarObject.objectKey))
      .limit(25);
    for (const avatar of obsolete) {
      // eslint-disable-next-line no-await-in-loop -- Bound cleanup memory and R2 calls to one object at a time.
      await finishDeletion(avatar);
    }
  }
  return {
    async getCurrent(userId: string) {
      const [owner] = await db
        .select({ image: user.image })
        .from(user)
        .where(and(eq(user.id, userId), isNull(user.deletionRequestedAt)))
        .limit(1);
      return owner ?? null;
    },
    async isReadable(userId: string, objectKey: string) {
      const [avatar] = await db
        .select({ objectKey: avatarObject.objectKey })
        .from(avatarObject)
        .where(
          and(
            eq(avatarObject.userId, userId),
            eq(avatarObject.objectKey, objectKey),
            eq(avatarObject.state, "ready"),
            referenced,
          ),
        )
        .limit(1);
      return Boolean(avatar);
    },
    async replace(
      userId: string,
      expectedImage: string | null,
      body: Uint8Array<ArrayBuffer>,
      contentType: string,
    ): Promise<string | null> {
      if (!(await accountIsActive(userId))) return null;
      const generation = crypto.randomUUID();
      const objectKey = avatarObjectKey(userId, generation);
      const avatarUrl = buildManagedAvatarUrl(authOrigin, userId, generation);
      const [reserved] = await db
        .insert(avatarObject)
        .select(
          sql`SELECT ${objectKey}, ${userId}, ${avatarUrl}, 'uploading', ${Math.floor(now().getTime() / 1000)} FROM ${user} WHERE ${activeOwner(userId, expectedImage)}`,
        )
        .onConflictDoNothing()
        .returning();
      if (!reserved) return null;
      try {
        const stored = await bucket.put(objectKey, body, {
          onlyIf: { etagDoesNotMatch: "*" },
          httpMetadata: { cacheControl: PUBLIC_AVATAR_CACHE_CONTROL, contentType },
        });
        if (!stored || !(await accountIsActive(userId))) {
          await discard(reserved);
          return null;
        }
        const [updated] = await db.batch([
          db
            .update(user)
            .set({ image: avatarUrl, updatedAt: now() })
            .where(
              and(
                activeOwner(userId, expectedImage),
                sql`EXISTS (SELECT 1 FROM ${avatarObject} WHERE ${avatarObject.objectKey} = ${objectKey} AND ${avatarObject.state} = 'uploading')`,
              ),
            )
            .returning({ id: user.id }),
          db
            .update(avatarObject)
            .set({ state: "ready", updatedAt: now() })
            .where(
              and(
                eq(avatarObject.objectKey, objectKey),
                eq(avatarObject.state, "uploading"),
                referenced,
              ),
            ),
          db
            .update(avatarObject)
            .set({ state: "deleting", updatedAt: now() })
            .where(
              and(
                eq(avatarObject.userId, userId),
                eq(avatarObject.state, "ready"),
                sql`NOT ${referenced}`,
              ),
            ),
        ]);
        if (updated.length === 0) {
          await discard(reserved);
          return null;
        }
      } catch (error) {
        await discard(reserved).catch(() => undefined);
        throw error;
      }
      await cleanupOwner(userId).catch(() => undefined);
      return avatarUrl;
    },
    async remove(userId: string, expectedImage: string | null): Promise<boolean> {
      if (!(await accountIsActive(userId))) return false;
      const [, removed] = await db.batch([
        db
          .update(avatarObject)
          .set({ state: "deleting", updatedAt: now() })
          .where(
            and(
              eq(avatarObject.userId, userId),
              inArray(avatarObject.state, ["uploading", "ready"]),
              sql`EXISTS (SELECT 1 FROM ${user} WHERE ${activeOwner(userId, expectedImage)})`,
            ),
          ),
        db
          .update(user)
          .set({ image: null, updatedAt: now() })
          .where(activeOwner(userId, expectedImage))
          .returning({ id: user.id }),
      ]);
      if (removed.length === 0) return false;
      await cleanupOwner(userId).catch(() => undefined);
      return true;
    },
    async resume(): Promise<void> {
      const cutoff = new Date(now().getTime() - INTERRUPTED_UPLOAD_MS);
      const pending = await db
        .select()
        .from(avatarObject)
        .where(
          or(
            eq(avatarObject.state, "deleting"),
            and(eq(avatarObject.state, "uploading"), lte(avatarObject.updatedAt, cutoff)),
            and(eq(avatarObject.state, "ready"), sql`NOT ${referenced}`),
          ),
        )
        .orderBy(asc(avatarObject.updatedAt), asc(avatarObject.objectKey))
        .limit(25);
      const results = [];
      for (const avatar of pending) {
        results.push(
          // eslint-disable-next-line no-await-in-loop -- Each invocation claims at most 25 objects and performs bounded sequential cleanup.
          await (async () => {
            const [claimed] = await db
              .update(avatarObject)
              .set({ state: "deleting", updatedAt: now() })
              .where(
                and(
                  eq(avatarObject.objectKey, avatar.objectKey),
                  or(
                    eq(avatarObject.state, "deleting"),
                    and(eq(avatarObject.state, "uploading"), lte(avatarObject.updatedAt, cutoff)),
                    and(eq(avatarObject.state, "ready"), sql`NOT ${referenced}`),
                  ),
                ),
              )
              .returning();
            if (claimed) await finishDeletion(claimed);
          })().then(
            () => true,
            () => false,
          ),
        );
      }
      if (results.includes(false)) throw new Error("Avatar cleanup is incomplete");
    },
  };
}

export type AvatarLifecycle = ReturnType<typeof createAvatarLifecycle>;

export function createRuntimeAvatarLifecycle(
  bindings: ServerBindings,
  accountIsActive: (userId: string) => Promise<boolean>,
) {
  return createAvatarLifecycle({
    db: getDb(bindings.DB),
    bucket: createGuardedMediaBucket(bindings, accountIsActive),
    accountIsActive,
    authOrigin: new URL(parseServerEnv(bindings).BETTER_AUTH_URL).origin,
  });
}

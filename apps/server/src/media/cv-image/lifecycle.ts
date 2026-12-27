import { and, asc, eq, inArray, isNotNull, isNull, lte, or, sql } from "drizzle-orm";
import { cvDocumentImageIds, type CvDocument } from "@working-cv/cv-document";
import type { Database } from "~/db/index";
import { cvImage, user } from "~/db/schema";

export const MAX_CV_IMAGES_PER_USER = 60;
const INTERRUPTED_OPERATION_AGE_MS = 15 * 60 * 1000;
const GALLERY_DRAFT_TTL_SECONDS = 24 * 60 * 60;
export type CvImageRecord = typeof cvImage.$inferSelect;

export function cvImagesReady(userId: string, document: CvDocument) {
  const ids = [...cvDocumentImageIds(document)];
  return sql`NOT EXISTS (
    SELECT 1 FROM json_each(${JSON.stringify(ids)}) AS image
    WHERE NOT EXISTS (SELECT 1 FROM cv_image
      WHERE user_id = ${userId} AND image_id = image.value AND state = 'ready')
  )`;
}

export async function getCvImage(db: Database, userId: string, imageId: string) {
  const [image] = await db
    .select()
    .from(cvImage)
    .where(and(eq(cvImage.userId, userId), eq(cvImage.imageId, imageId)))
    .limit(1);
  return image ?? null;
}

export async function getReadableCvImage(db: Database, userId: string, imageId: string) {
  const image = await getCvImage(db, userId, imageId);
  return image && (image.state === "ready" || image.state === "checking") ? image : null;
}

interface ImageLifecycleDependencies {
  db: Database;
  bucket: Pick<R2Bucket, "delete">;
  isImageReferenced: (userId: string, imageId: string) => Promise<boolean>;
  now?: () => Date;
}

function identity(image: CvImageRecord) {
  return and(
    eq(cvImage.userId, image.userId),
    eq(cvImage.imageId, image.imageId),
    eq(cvImage.objectKey, image.objectKey),
    eq(cvImage.operationId, image.operationId),
  );
}

export function createCvImageLifecycle({
  db,
  bucket,
  isImageReferenced,
  now = () => new Date(),
}: ImageLifecycleDependencies) {
  async function finishDeletion(image: CvImageRecord) {
    await bucket.delete(image.objectKey);
    await db.delete(cvImage).where(and(identity(image), eq(cvImage.state, "deleting")));
  }
  async function checkDeletion(image: CvImageRecord): Promise<202 | 204> {
    const checking = and(identity(image), eq(cvImage.state, "checking"));
    let referenced: boolean;
    try {
      referenced = await isImageReferenced(image.userId, image.imageId);
    } catch (error) {
      await db
        .update(cvImage)
        .set({ state: "ready", draftExpiresAt: now(), updatedAt: now() })
        .where(checking);
      throw error;
    }
    const [reserved] = await db
      .update(cvImage)
      .set({ state: referenced ? "ready" : "deleting", draftExpiresAt: null, updatedAt: now() })
      .where(checking)
      .returning();
    if (!reserved || referenced) return 202;
    await finishDeletion(reserved);
    return 204;
  }
  return {
    async reserveUpload(
      userId: string,
      imageId: string,
      gallerySha256?: string,
    ): Promise<CvImageRecord | null> {
      const operationId = crypto.randomUUID();
      const objectKey = `cv-images/${userId}/${imageId}.${operationId}.webp`;
      const timestamp = Math.floor(now().getTime() / 1000);
      const expiresAt = gallerySha256 ? timestamp + GALLERY_DRAFT_TTL_SECONDS : null;
      const activeOwner = sql`EXISTS (SELECT 1 FROM ${user} WHERE id = ${userId} AND deletion_requested_at IS NULL)`;
      const [image] = await db
        .insert(cvImage)
        .select(sql`SELECT ${userId}, ${imageId}, ${objectKey}, 'uploading', ${operationId}, ${timestamp}, NULL, ${expiresAt}, ${gallerySha256 ?? null}
        WHERE ${activeOwner}
        AND (SELECT count(*) FROM cv_image WHERE user_id = ${userId}) < ${MAX_CV_IMAGES_PER_USER}`)
        .onConflictDoNothing()
        .returning();
      if (image || !gallerySha256) return image ?? null;
      const [replay] = await db
        .update(cvImage)
        .set({
          draftExpiresAt: sql`CASE WHEN ${cvImage.draftExpiresAt} IS NOT NULL THEN ${expiresAt} END`,
        })
        .where(
          and(
            eq(cvImage.userId, userId),
            eq(cvImage.imageId, imageId),
            eq(cvImage.gallerySha256, gallerySha256),
            eq(cvImage.state, "ready"),
            isNull(cvImage.deleteRequestedAt),
            activeOwner,
          ),
        )
        .returning();
      return replay ?? null;
    },
    async completeUpload(image: CvImageRecord): Promise<boolean> {
      const completed = await db
        .update(cvImage)
        .set({ state: "ready", updatedAt: now() })
        .where(
          and(
            identity(image),
            eq(cvImage.state, "uploading"),
            sql`EXISTS (SELECT 1 FROM ${user} WHERE id = ${image.userId} AND deletion_requested_at IS NULL)`,
          ),
        )
        .returning({ imageId: cvImage.imageId });
      return completed.length === 1;
    },
    async abandonUpload(image: CvImageRecord): Promise<void> {
      const [reserved] = await db
        .update(cvImage)
        .set({ state: "deleting", updatedAt: now() })
        .where(and(identity(image), eq(cvImage.state, "uploading")))
        .returning();
      if (reserved) await finishDeletion(reserved);
    },
    async remove(userId: string, imageId: string): Promise<202 | 204 | 409> {
      const [reserved] = await db
        .update(cvImage)
        .set({
          state: "checking",
          operationId: crypto.randomUUID(),
          updatedAt: now(),
          deleteRequestedAt: now(),
        })
        .where(
          and(eq(cvImage.userId, userId), eq(cvImage.imageId, imageId), eq(cvImage.state, "ready")),
        )
        .returning();
      const image = reserved ?? (await getCvImage(db, userId, imageId));
      if (!image) return 204;
      if (!reserved && image.state !== "deleting") return image.deleteRequestedAt ? 202 : 409;
      try {
        if (reserved) return await checkDeletion(reserved);
        await finishDeletion(image);
        return 204;
      } catch {
        return 202;
      }
    },
    async resume(): Promise<void> {
      const cutoff = new Date(now().getTime() - INTERRUPTED_OPERATION_AGE_MS);
      const due = or(
        and(
          isNotNull(cvImage.deleteRequestedAt),
          lte(cvImage.updatedAt, new Date(now().getTime() - 24 * 60 * 60 * 1000)),
        ),
        lte(cvImage.draftExpiresAt, now()),
      );
      const images = await db
        .select()
        .from(cvImage)
        .where(
          or(
            eq(cvImage.state, "deleting"),
            and(eq(cvImage.state, "ready"), due),
            and(inArray(cvImage.state, ["uploading", "checking"]), lte(cvImage.updatedAt, cutoff)),
          ),
        )
        .orderBy(asc(cvImage.updatedAt), asc(cvImage.objectKey))
        .limit(25);
      let failed = false;
      await images.reduce<Promise<void>>(async (previous, image) => {
        await previous;
        try {
          if (image.state === "deleting") {
            await db.update(cvImage).set({ updatedAt: now() }).where(identity(image));
            await finishDeletion(image);
            return;
          }
          const [claimed] = await db
            .update(cvImage)
            .set({
              state: image.state === "uploading" ? "deleting" : "checking",
              operationId: crypto.randomUUID(),
              updatedAt: now(),
            })
            .where(
              and(
                identity(image),
                eq(cvImage.state, image.state),
                image.state === "ready" ? due : lte(cvImage.updatedAt, cutoff),
              ),
            )
            .returning();
          if (!claimed) return;
          if (claimed.state === "deleting") await finishDeletion(claimed);
          else await checkDeletion(claimed);
        } catch {
          failed = true;
        }
      }, Promise.resolve());
      if (failed) throw new Error("CV image cleanup is incomplete");
    },
  };
}

export type CvImageLifecycle = ReturnType<typeof createCvImageLifecycle>;

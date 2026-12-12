import { and, desc, eq, lt, sql } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { cvResumeLimit, type CvDocument } from "@working-cv/cv-document";
import type { Database } from "./index";
import { cvDocument, cvDocumentRevision, cvVariant, publicCv, user } from "./schema";
import { cvImagesReady, getReadableCvImage } from "../cv-image-lifecycle";
import { createShareToken } from "../share-token";
import {
  loadCvViewTotal,
  loadCvViewDays,
  loadCvViewHours,
  loadCvViewWindowUniques,
  loadCvViewBreakdown,
} from "../cv-views";

const DOCUMENT_HISTORY_LIMIT = 50;
const profileColumns = {
  avatarUrl: user.image,
  preferredLocale: user.preferredLocale,
  publicationResumeId: user.publicationResumeId,
  userId: user.id,
  username: user.username,
};

type OwnerContext = { db: Database; userId: string | null };
type PublicationValues = Pick<
  typeof publicCv.$inferSelect,
  "payload" | "version" | "displayName" | "headline" | "location" | "documentRevision" | "updatedAt"
> & { updatedAt: Date };
export type PublicationState = { shareToken?: string | null; publicUrlEnabled: boolean };

export function requireOwnerId(ctx: Pick<OwnerContext, "userId">): string {
  if (!ctx.userId)
    throw new GraphQLError("Unauthorized", { extensions: { code: "UNAUTHENTICATED" } });
  return ctx.userId;
}

export function ownerData(ctx: OwnerContext) {
  const userId = requireOwnerId(ctx);
  const db = ctx.db;
  const variant = async (id: string) =>
    db.query.cvVariant.findFirst({
      where: and(eq(cvVariant.userId, userId), eq(cvVariant.id, id)),
    });
  function writableDocument(document: CvDocument) {
    return sql`EXISTS (SELECT 1 FROM ${user} WHERE ${user.id} = ${userId} AND ${user.deletionRequestedAt} IS NULL) AND ${cvImagesReady(userId, document)}`;
  }
  function sourceRevision(resumeId?: string | null) {
    return resumeId == null
      ? sql`COALESCE((SELECT revision FROM cv_document WHERE user_id = ${userId}), 0)`
      : sql`(SELECT revision FROM cv_variant WHERE user_id = ${userId} AND id = ${resumeId})`;
  }
  function selectedSource(resumeId?: string | null) {
    return sql`EXISTS (SELECT 1 FROM user WHERE id = ${userId} AND deletion_requested_at IS NULL AND publication_resume_id IS ${resumeId ?? null})`;
  }
  function reviewedDocument(
    values: PublicationValues,
    document: CvDocument,
    resumeId?: string | null,
  ) {
    return sql`${sourceRevision(resumeId)} = ${values.documentRevision} AND ${cvImagesReady(userId, document)}`;
  }
  return {
    userId,
    profile: async () => {
      const [profile] = await db
        .select(profileColumns)
        .from(user)
        .where(eq(user.id, userId))
        .limit(1);
      return profile ?? null;
    },
    document: async (resumeId?: string | null) =>
      resumeId == null
        ? db.query.cvDocument.findFirst({ where: eq(cvDocument.userId, userId) })
        : variant(resumeId),
    publication: async () => db.query.publicCv.findFirst({ where: eq(publicCv.userId, userId) }),
    updateProfile: async (values: { username?: string; preferredLocale?: string }) => {
      const [profile] = await db
        .update(user)
        .set({
          username: values.username,
          preferredLocale: values.preferredLocale,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(user.id, userId),
            values.username === undefined
              ? undefined
              : sql`NOT EXISTS (SELECT 1 FROM ${user} WHERE ${user.username} = ${values.username} AND ${user.id} != ${userId})`,
          ),
        )
        .returning(profileColumns);
      return profile ?? null;
    },
    setDiscoverability: async (discoverable: boolean) =>
      db
        .update(publicCv)
        .set({ discoverable })
        .where(
          and(
            eq(publicCv.userId, userId),
            discoverable ? eq(publicCv.publicUrlEnabled, true) : undefined,
          ),
        ),
    rotateShareToken: async () =>
      db
        .update(publicCv)
        .set({ shareToken: createShareToken() })
        .where(eq(publicCv.userId, userId)),
    unpublish: async () => db.delete(publicCv).where(eq(publicCv.userId, userId)),
    history: async () =>
      db
        .select({
          revision: cvDocumentRevision.revision,
          createdAt: cvDocumentRevision.createdAt,
          source: cvDocumentRevision.source,
        })
        .from(cvDocumentRevision)
        .where(eq(cvDocumentRevision.userId, userId))
        .orderBy(desc(cvDocumentRevision.revision))
        .limit(DOCUMENT_HISTORY_LIMIT),
    revision: async (revision: number) => {
      const [stored] = await db
        .select()
        .from(cvDocumentRevision)
        .where(
          and(eq(cvDocumentRevision.userId, userId), eq(cvDocumentRevision.revision, revision)),
        )
        .limit(1);
      return stored;
    },
    variants: async () =>
      db
        .select({
          id: cvVariant.id,
          name: cvVariant.name,
          locale: cvVariant.locale,
          createdAt: cvVariant.createdAt,
          updatedAt: cvVariant.updatedAt,
          pdfOptions: cvVariant.pdfOptions,
        })
        .from(cvVariant)
        .where(eq(cvVariant.userId, userId))
        .orderBy(desc(cvVariant.updatedAt), cvVariant.id)
        .limit(cvResumeLimit),
    variant,
    deleteVariant: async (id: string) => {
      const removed = await db
        .delete(cvVariant)
        .where(
          and(
            eq(cvVariant.userId, userId),
            eq(cvVariant.id, id),
            sql`NOT EXISTS (SELECT 1 FROM user WHERE id = ${userId} AND publication_resume_id = ${id})`,
          ),
        )
        .returning({ id: cvVariant.id });
      return removed.length > 0;
    },
    variantCount: async () => {
      const [result] = await db
        .select({ count: sql<number>`count(*)` })
        .from(cvVariant)
        .where(eq(cvVariant.userId, userId));
      return result?.count ?? 0;
    },
    readableImage: (imageId: string) => getReadableCvImage(db, userId, imageId),
    viewTotal: () => loadCvViewTotal(db, userId),
    viewDays: (since: string, until?: string) => loadCvViewDays(db, userId, since, until),
    viewHours: (since: string, until: string) => loadCvViewHours(db, userId, since, until),
    viewWindowUniques: (since: string, until: string) =>
      loadCvViewWindowUniques(db, userId, since, until),
    viewBreakdown: (since: string, until: string) => loadCvViewBreakdown(db, userId, since, until),
    async saveDocument(
      payload: string,
      document: CvDocument,
      expectedRevision: number,
      source: string,
      resumeId?: string | null,
    ) {
      const revision = expectedRevision + 1;
      const now = new Date();
      const activeOwner = writableDocument(document);
      if (resumeId != null) {
        const written = await db
          .update(cvVariant)
          .set({ payload, revision, updatedAt: now })
          .where(
            and(
              eq(cvVariant.userId, userId),
              eq(cvVariant.id, resumeId),
              eq(cvVariant.revision, expectedRevision),
              activeOwner,
            ),
          )
          .returning({ id: cvVariant.id });
        return written.length > 0;
      }
      const write =
        expectedRevision === 0
          ? db
              .insert(cvDocument)
              .select(
                sql`SELECT ${userId}, ${payload}, 1, ${revision}, ${Math.floor(now.getTime() / 1000)} WHERE ${activeOwner}`,
              )
              .onConflictDoNothing()
              .returning({ revision: cvDocument.revision })
          : db
              .update(cvDocument)
              .set({ payload, version: 1, revision, updatedAt: now })
              .where(
                and(
                  eq(cvDocument.userId, userId),
                  eq(cvDocument.revision, expectedRevision),
                  activeOwner,
                ),
              )
              .returning({ revision: cvDocument.revision });
      const [, written] = await db.batch([
        db
          .insert(cvDocumentRevision)
          .select(sql`SELECT user_id, revision, payload, version, CASE WHEN updated_at > 0 THEN updated_at ELSE ${Math.floor(now.getTime() / 1000)} END, ${"baseline"}
      FROM cv_document WHERE user_id = ${userId} AND revision = ${expectedRevision}`)
          .onConflictDoNothing(),
        write,
        db
          .insert(cvDocumentRevision)
          .select(sql`SELECT user_id, revision, payload, version, updated_at, ${source}
      FROM cv_document WHERE user_id = ${userId} AND revision = ${revision} AND payload = ${payload}`)
          .onConflictDoNothing(),
        db
          .delete(cvDocumentRevision)
          .where(
            and(
              eq(cvDocumentRevision.userId, userId),
              lt(
                cvDocumentRevision.revision,
                sql`(SELECT revision - ${DOCUMENT_HISTORY_LIMIT - 1} FROM cv_document WHERE user_id = ${userId})`,
              ),
            ),
          ),
      ]);

      return written.length > 0;
    },
    async publish(
      values: PublicationValues,
      document: CvDocument,
      publicUrlEnabled: boolean,
      previous?: PublicationState | null,
      resumeId?: string | null,
    ) {
      const currentDocumentPredicate = and(
        selectedSource(resumeId),
        reviewedDocument(values, document, resumeId),
      );
      const written = previous
        ? await db
            .update(publicCv)
            .set({
              ...values,
              publicUrlEnabled,
              ...(!publicUrlEnabled && previous.shareToken == null
                ? { shareToken: createShareToken() }
                : {}),
              ...(publicUrlEnabled ? {} : { discoverable: false }),
            })
            .where(
              and(
                eq(publicCv.userId, userId),
                sql`${publicCv.shareToken} IS ${previous.shareToken ?? null}`,
                eq(publicCv.publicUrlEnabled, previous.publicUrlEnabled),
                currentDocumentPredicate,
              ),
            )
            .returning({ userId: publicCv.userId })
        : await db
            .insert(publicCv)
            .select(
              sql`SELECT ${userId}, ${values.payload}, 1, 0, ${publicUrlEnabled ? 1 : 0}, ${createShareToken()}, ${values.displayName}, ${values.headline}, ${values.location}, ${values.documentRevision}, ${Math.floor(values.updatedAt.getTime() / 1000)} WHERE ${currentDocumentPredicate}`,
            )
            .onConflictDoNothing()
            .returning({ userId: publicCv.userId });

      return written.length > 0;
    },
    async syncPublication(
      values: PublicationValues,
      document: CvDocument,
      expectedShareToken: string,
      resumeId?: string | null,
    ) {
      const written = await db
        .update(publicCv)
        .set(values)
        .where(
          and(
            eq(publicCv.userId, userId),
            eq(publicCv.shareToken, expectedShareToken),
            selectedSource(resumeId),
            reviewedDocument(values, document, resumeId),
          ),
        )
        .returning({ userId: publicCv.userId });
      return written.length > 0;
    },
    async setPublicationResume(
      resumeId: string | null,
      previousId: string | null,
      review: {
        publication: PublicationState;
        values: PublicationValues;
        document: CvDocument;
      } | null,
    ) {
      const guard = and(
        selectedSource(previousId),
        review
          ? and(
              reviewedDocument(review.values, review.document, resumeId),
              sql`EXISTS (SELECT 1 FROM public_cv WHERE user_id = ${userId} AND share_token IS ${review.publication.shareToken ?? null} AND public_url_enabled = ${Number(review.publication.publicUrlEnabled)})`,
            )
          : and(
              resumeId == null ? undefined : sql`${sourceRevision(resumeId)} IS NOT NULL`,
              sql`NOT EXISTS (SELECT 1 FROM public_cv WHERE user_id = ${userId})`,
            ),
      );
      const select = db
        .update(user)
        .set({ publicationResumeId: resumeId, updatedAt: new Date() })
        .where(and(eq(user.id, userId), guard))
        .returning({ id: user.id });
      if (!review) return (await select).length > 0;
      const [, selected] = await db.batch([
        db
          .update(publicCv)
          .set(review.values)
          .where(and(eq(publicCv.userId, userId), guard)),
        select,
      ]);
      return selected.length > 0;
    },
    async saveVariant(
      input: {
        id: string;
        name: string;
        locale: string;
        expectedRevision?: number | null;
        copyFromId?: string | null;
        pdfOptions: string | null;
      },
      document: CvDocument,
      payload: string,
    ) {
      const now = Math.floor(Date.now() / 1000);
      const written = await db
        .insert(cvVariant)
        .select(sql`SELECT ${input.id}, ${userId}, ${input.name}, ${input.locale}, ${payload}, 1, ${input.pdfOptions}, ${now}, ${now}, 1
        WHERE ${writableDocument(document)}
        AND ${input.expectedRevision == null ? sql`1` : sql`${sourceRevision(input.copyFromId)} = ${input.expectedRevision}`}
        AND (SELECT count(*) FROM cv_variant WHERE user_id = ${userId}) < ${cvResumeLimit}`)
        .onConflictDoNothing()
        .returning({ id: cvVariant.id });
      return written.length > 0;
    },
  } satisfies Record<
    string,
    string | ((...args: never[]) => Promise<unknown> & { toSQL?: never; getSQL?: never })
  >;
}

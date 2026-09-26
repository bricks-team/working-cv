import { and, desc, eq, lt, sql } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { createPublicCvDocument, parseCvDocumentPayload } from "@working-cv/cv-document";
import { cvDocument, cvDocumentRevision, publicCv, user } from "./db/schema";
import type { GraphQLContext } from "./graphql/context";
import { validationError } from "./graphql/inputs";
import { createShareToken } from "./share-token";
import { observeOperation } from "./operation-logging";
import { cvImagesReady } from "./cv-image-lifecycle";

export const DOCUMENT_HISTORY_LIMIT = 50;

export function requireDocumentOwner(ctx: GraphQLContext): string {
  if (!ctx.userId)
    throw new GraphQLError("Unauthorized", { extensions: { code: "UNAUTHENTICATED" } });
  return ctx.userId;
}

export function documentConflict(): never {
  throw new GraphQLError("The CV changed. Reload the latest document before saving.", {
    extensions: { code: "CONFLICT" },
  });
}

function assertRevision(revision: number) {
  if (!Number.isSafeInteger(revision) || revision < 0)
    throw validationError("Invalid document revision");
}

export function parseDocumentPayload(payload: string, version: number) {
  try {
    return parseCvDocumentPayload(payload, version);
  } catch {
    throw validationError("Unsupported CV document");
  }
}

export async function saveCvDocument(
  ctx: GraphQLContext,
  input: { payload: string; version: number; expectedRevision: number },
  source = ctx.session ? "web" : "mcp",
) {
  return observeOperation("cv.save", async () => {
    const userId = requireDocumentOwner(ctx);
    assertRevision(input.expectedRevision);
    const document = parseDocumentPayload(input.payload, input.version);
    const payload = await ctx.documentCipher.encrypt(JSON.stringify(document), userId, 1);
    const revision = input.expectedRevision + 1;
    const now = new Date();
    const activeOwner = sql`EXISTS (SELECT 1 FROM ${user} WHERE ${user.id} = ${userId} AND ${user.deletionRequestedAt} IS NULL) AND ${cvImagesReady(userId, document)}`;
    const write =
      input.expectedRevision === 0
        ? ctx.db
            .insert(cvDocument)
            .select(
              sql`SELECT ${userId}, ${payload}, 1, ${revision}, ${Math.floor(now.getTime() / 1000)} WHERE ${activeOwner}`,
            )
            .onConflictDoNothing()
            .returning({ revision: cvDocument.revision })
        : ctx.db
            .update(cvDocument)
            .set({ payload, version: 1, revision, updatedAt: now })
            .where(
              and(
                eq(cvDocument.userId, userId),
                eq(cvDocument.revision, input.expectedRevision),
                activeOwner,
              ),
            )
            .returning({ revision: cvDocument.revision });
    const [, written] = await ctx.db.batch([
      ctx.db
        .insert(cvDocumentRevision)
        .select(sql`SELECT user_id, revision, payload, version, CASE WHEN updated_at > 0 THEN updated_at ELSE ${Math.floor(now.getTime() / 1000)} END, ${"baseline"}
      FROM cv_document WHERE user_id = ${userId} AND revision = ${input.expectedRevision}`)
        .onConflictDoNothing(),
      write,
      ctx.db
        .insert(cvDocumentRevision)
        .select(sql`SELECT user_id, revision, payload, version, updated_at, ${source}
      FROM cv_document WHERE user_id = ${userId} AND revision = ${revision} AND payload = ${payload}`)
        .onConflictDoNothing(),
      ctx.db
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
    if (!written.length) documentConflict();
    return { userId, document: { payload: JSON.stringify(document), version: 1, revision } };
  });
}

interface PublicationState {
  shareToken: string;
  publicUrlEnabled: boolean;
}

async function publicationDocument(ctx: GraphQLContext, expectedRevision: number) {
  const userId = requireDocumentOwner(ctx);
  assertRevision(expectedRevision);
  const stored = await ctx.db.query.cvDocument.findFirst({
    where: eq(cvDocument.userId, userId),
  });
  if (!stored || stored.revision !== expectedRevision) documentConflict();
  const document = createPublicCvDocument(
    parseDocumentPayload(
      await ctx.documentCipher.decrypt(stored.payload, userId, stored.version),
      stored.version,
    ),
  );
  return {
    userId,
    values: {
      payload: JSON.stringify(document),
      version: 1,
      displayName: document.profile?.displayName?.trim() || null,
      headline: document.profile?.headline?.trim() || null,
      location: document.profile?.location?.trim() || null,
      documentRevision: stored.revision,
      updatedAt: new Date(),
    },
    currentDocument: sql`EXISTS (SELECT 1 FROM cv_document INNER JOIN user ON user.id = cv_document.user_id
      WHERE cv_document.user_id = ${userId} AND cv_document.revision = ${stored.revision} AND user.deletion_requested_at IS NULL) AND ${cvImagesReady(userId, document)}`,
  };
}

export async function publishCvDocument(
  ctx: GraphQLContext,
  input: {
    expectedRevision: number;
    publicUrlEnabled: boolean;
    expectedPublication?: PublicationState | null;
  },
) {
  return observeOperation("cv.publish", async () => {
    const { userId, values, currentDocument } = await publicationDocument(
      ctx,
      input.expectedRevision,
    );
    const previous = input.expectedPublication;
    const written = previous
      ? await ctx.db
          .update(publicCv)
          .set({
            ...values,
            publicUrlEnabled: input.publicUrlEnabled,
            ...(input.publicUrlEnabled ? {} : { discoverable: false }),
          })
          .where(
            and(
              eq(publicCv.userId, userId),
              eq(publicCv.shareToken, previous.shareToken),
              eq(publicCv.publicUrlEnabled, previous.publicUrlEnabled),
              currentDocument,
            ),
          )
          .returning({ userId: publicCv.userId })
      : await ctx.db
          .insert(publicCv)
          .select(
            sql`SELECT ${userId}, ${values.payload}, 1, 0, ${input.publicUrlEnabled ? 1 : 0}, ${createShareToken()}, ${values.displayName}, ${values.headline}, ${values.location}, ${values.documentRevision}, ${Math.floor(values.updatedAt.getTime() / 1000)} WHERE ${currentDocument}`,
          )
          .onConflictDoNothing()
          .returning({ userId: publicCv.userId });
    if (!written.length) documentConflict();
    return { userId };
  });
}

export async function syncPublishedCvDocument(
  ctx: GraphQLContext,
  input: { expectedRevision: number; expectedShareToken: string },
) {
  return observeOperation("cv.sync", async () => {
    const { userId, values, currentDocument } = await publicationDocument(
      ctx,
      input.expectedRevision,
    );
    const written = await ctx.db
      .update(publicCv)
      .set(values)
      .where(
        and(
          eq(publicCv.userId, userId),
          eq(publicCv.shareToken, input.expectedShareToken),
          currentDocument,
        ),
      )
      .returning({ userId: publicCv.userId });
    if (!written.length) documentConflict();
    return { userId };
  });
}

export async function loadCvHistory(ctx: GraphQLContext) {
  const userId = requireDocumentOwner(ctx);
  return ctx.db
    .select({
      revision: cvDocumentRevision.revision,
      createdAt: cvDocumentRevision.createdAt,
      source: cvDocumentRevision.source,
    })
    .from(cvDocumentRevision)
    .where(eq(cvDocumentRevision.userId, userId))
    .orderBy(desc(cvDocumentRevision.revision))
    .limit(DOCUMENT_HISTORY_LIMIT);
}

export async function loadCvRevision(ctx: GraphQLContext, revision: number) {
  const userId = requireDocumentOwner(ctx);
  const [stored] = await ctx.db
    .select()
    .from(cvDocumentRevision)
    .where(and(eq(cvDocumentRevision.userId, userId), eq(cvDocumentRevision.revision, revision)))
    .limit(1);
  if (!stored) return null;
  return {
    payload: await ctx.documentCipher.decrypt(stored.payload, userId, stored.version),
    version: stored.version,
    revision: stored.revision,
  };
}

export async function restoreCvRevision(
  ctx: GraphQLContext,
  revision: number,
  expectedRevision: number,
) {
  return observeOperation("cv.restore", async () => {
    const restored = await loadCvRevision(ctx, revision);
    if (!restored) throw validationError("Revision not found");
    return saveCvDocument(
      ctx,
      { payload: restored.payload, version: restored.version, expectedRevision },
      "restore",
    );
  });
}

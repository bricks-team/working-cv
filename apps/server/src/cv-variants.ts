import { and, desc, eq, sql } from "drizzle-orm";
import { cvPdfOptionsSchema } from "@working-cv/cv-document";
import { cvDocument, cvVariant } from "./db/schema";
import {
  documentConflict,
  parseDocumentPayload,
  requireDocumentOwner,
  saveCvDocument,
} from "./cv-documents";
import { cvImagesReady } from "./cv-image-lifecycle";
import type { GraphQLContext } from "./graphql/context";
import { validationError } from "./graphql/inputs";

export async function listCvVariants(ctx: GraphQLContext) {
  const userId = requireDocumentOwner(ctx);
  return ctx.db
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
    .orderBy(desc(cvVariant.updatedAt))
    .limit(20);
}

export async function saveCvVariant(
  ctx: GraphQLContext,
  input: { name: string; locale: string; expectedRevision: number; pdfOptions?: string | null },
) {
  const userId = requireDocumentOwner(ctx);
  const name = input.name.trim();
  if (!name || name.length > 80 || !["en", "ko", "ja", "zh-Hans", "zh-Hant"].includes(input.locale))
    throw validationError("Invalid saved version");
  let pdfOptions: string | null = null;
  if (input.pdfOptions) {
    try {
      pdfOptions = JSON.stringify(cvPdfOptionsSchema.parse(JSON.parse(input.pdfOptions)));
    } catch {
      throw validationError("Invalid PDF options");
    }
  }
  const id = crypto.randomUUID();
  const now = Math.floor(Date.now() / 1000);
  const stored = await ctx.db.query.cvDocument.findFirst({ where: eq(cvDocument.userId, userId) });
  if (!stored || stored.revision !== input.expectedRevision) documentConflict();
  const document = parseDocumentPayload(
    await ctx.documentCipher.decrypt(stored.payload, userId, stored.version),
    stored.version,
  );
  const written = await ctx.db
    .insert(cvVariant)
    .select(sql`SELECT ${id}, ${userId}, ${name}, ${input.locale}, payload, version, ${pdfOptions}, ${now}, ${now}
    FROM cv_document WHERE user_id = ${userId} AND revision = ${input.expectedRevision}
    AND EXISTS (SELECT 1 FROM user WHERE id = ${userId} AND deletion_requested_at IS NULL)
    AND (SELECT count(*) FROM cv_variant WHERE user_id = ${userId}) < 20
    AND ${cvImagesReady(userId, document)}`)
    .returning({ id: cvVariant.id });
  if (!written.length) {
    const [result] = await ctx.db
      .select({ count: sql<number>`count(*)` })
      .from(cvVariant)
      .where(eq(cvVariant.userId, userId));
    if ((result?.count ?? 0) >= 20) throw validationError("Keep up to 20 saved versions");
    documentConflict();
  }
  return { id };
}

export async function loadCvVariant(ctx: GraphQLContext, id: string) {
  const userId = requireDocumentOwner(ctx);
  const [stored] = await ctx.db
    .select()
    .from(cvVariant)
    .where(and(eq(cvVariant.userId, userId), eq(cvVariant.id, id)))
    .limit(1);
  if (!stored) return null;
  return {
    ...stored,
    payload: await ctx.documentCipher.decrypt(stored.payload, userId, stored.version),
  };
}

export async function applyCvVariant(ctx: GraphQLContext, id: string, expectedRevision: number) {
  const stored = await loadCvVariant(ctx, id);
  if (!stored) throw validationError("Saved version not found");
  return saveCvDocument(
    ctx,
    { payload: stored.payload, version: stored.version, expectedRevision },
    "saved-version",
  );
}

export async function deleteCvVariant(ctx: GraphQLContext, id: string) {
  const userId = requireDocumentOwner(ctx);
  const removed = await ctx.db
    .delete(cvVariant)
    .where(and(eq(cvVariant.userId, userId), eq(cvVariant.id, id)))
    .returning({ id: cvVariant.id });
  return removed.length > 0;
}

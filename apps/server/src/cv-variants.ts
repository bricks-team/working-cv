import { cvPdfOptionsSchema } from "@working-cv/cv-document";
import { ownerData } from "./db/owner-data";
import { documentConflict, parseDocumentPayload, saveCvDocument } from "./cv-documents";
import type { GraphQLContext } from "./graphql/context";
import { validationError } from "./graphql/inputs";

export async function listCvVariants(ctx: GraphQLContext) {
  return ownerData(ctx).variants();
}

export async function saveCvVariant(
  ctx: GraphQLContext,
  input: { name: string; locale: string; expectedRevision: number; pdfOptions?: string | null },
) {
  const data = ownerData(ctx);
  const { userId } = data;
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
  const stored = await data.document();
  if (!stored || stored.revision !== input.expectedRevision) documentConflict();
  const document = parseDocumentPayload(
    await ctx.documentCipher.decrypt(stored.payload, userId, stored.version),
    stored.version,
  );
  if (
    !(await data.saveVariant(
      { id, name, locale: input.locale, expectedRevision: input.expectedRevision, pdfOptions },
      document,
    ))
  ) {
    if ((await data.variantCount()) >= 20) throw validationError("Keep up to 20 saved versions");
    documentConflict();
  }
  return { id };
}

export async function loadCvVariant(ctx: GraphQLContext, id: string) {
  const data = ownerData(ctx);
  const { userId } = data;
  const stored = await data.variant(id);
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
  return ownerData(ctx).deleteVariant(id);
}

import {
  createEmptyCvDocument,
  cvPdfOptionsSchema,
  cvResumeLimit,
  cvResumeNameMaxLength,
} from "@working-cv/cv-document";
import { z } from "zod";
import { ownerData } from "./db/owner-data";
import { documentConflict, parseDocumentPayload, saveCvDocument } from "./cv-documents";
import type { GraphQLContext } from "./graphql/context";
import { validationError } from "./graphql/inputs";

export async function listCvVariants(ctx: GraphQLContext) {
  return ownerData(ctx).variants();
}

export async function saveCvVariant(
  ctx: GraphQLContext,
  input: {
    id?: string | null;
    name: string;
    locale: string;
    expectedRevision?: number | null;
    copyFromId?: string | null;
    pdfOptions?: string | null;
  },
) {
  const data = ownerData(ctx);
  const { userId } = data;
  const name = input.name.trim();
  if (
    !name ||
    name.length > cvResumeNameMaxLength ||
    !["en", "ko", "ja", "zh-Hans", "zh-Hant"].includes(input.locale)
  )
    throw validationError("Invalid saved version");
  if (input.id != null && !z.uuidv4().safeParse(input.id).success)
    throw validationError("Invalid résumé ID");
  if (input.copyFromId != null && input.expectedRevision == null)
    throw validationError("A source revision is required");
  let pdfOptions: string | null = null;
  if (input.pdfOptions) {
    try {
      pdfOptions = JSON.stringify(cvPdfOptionsSchema.parse(JSON.parse(input.pdfOptions)));
    } catch {
      throw validationError("Invalid PDF options");
    }
  }
  const id = input.id ?? crypto.randomUUID();
  if (input.id && (await data.variant(id))?.name === name) return { id };
  const stored = input.expectedRevision == null ? null : await data.document(input.copyFromId);
  if (
    input.expectedRevision != null &&
    ((stored?.revision ?? 0) !== input.expectedRevision || (input.copyFromId != null && !stored))
  )
    documentConflict();
  const document = stored
    ? parseDocumentPayload(
        await ctx.documentCipher.decrypt(stored.payload, userId, stored.version),
        stored.version,
      )
    : createEmptyCvDocument();
  const encrypted = await ctx.documentCipher.encrypt(JSON.stringify(document), userId, 1);
  if (!(await data.saveVariant({ ...input, id, name, pdfOptions }, document, encrypted))) {
    if (input.id && (await data.variant(id))?.name === name) return { id };
    if ((await data.variantCount()) >= cvResumeLimit)
      throw validationError(`Keep up to ${cvResumeLimit} saved versions`);
    documentConflict();
  }
  return { id };
}

export async function applyCvVariant(ctx: GraphQLContext, id: string, expectedRevision: number) {
  const data = ownerData(ctx);
  const stored = await data.variant(id);
  if (!stored) throw validationError("Saved version not found");
  return saveCvDocument(
    ctx,
    {
      payload: await ctx.documentCipher.decrypt(stored.payload, data.userId, stored.version),
      version: stored.version,
      expectedRevision,
    },
    "saved-version",
  );
}

export async function deleteCvVariant(ctx: GraphQLContext, id: string) {
  const data = ownerData(ctx);
  if (!(await data.deleteVariant(id)) && (await data.profile())?.publicationResumeId === id) {
    throw validationError("Select another résumé in publishing settings before deleting this one");
  }
}

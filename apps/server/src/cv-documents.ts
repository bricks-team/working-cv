import { GraphQLError } from "graphql";
import {
  createEmptyCvDocument,
  createPublicCvDocument,
  parseCvDocumentPayload,
} from "@working-cv/cv-document";
import type { GraphQLContext } from "./graphql/context";
import { validationError } from "./graphql/inputs";
import { observeOperation } from "./operation-logging";
import { ownerData, type PublicationState } from "./db/owner-data";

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
  input: { payload: string; version: number; expectedRevision: number; resumeId?: string | null },
  source = ctx.session ? "web" : "mcp",
) {
  return observeOperation("cv.save", async () => {
    const data = ownerData(ctx);
    const { userId } = data;
    assertRevision(input.expectedRevision);
    const document = parseDocumentPayload(input.payload, input.version);
    const payload = JSON.stringify(document);
    const encrypted = await ctx.documentCipher.encrypt(payload, userId, 1);
    const revision = input.expectedRevision + 1;
    if (
      !(await data.saveDocument(
        encrypted,
        document,
        input.expectedRevision,
        source,
        input.resumeId,
      ))
    )
      documentConflict();
    return { userId, resumeId: input.resumeId, document: { payload, version: 1, revision } };
  });
}

async function publicationDocument(
  ctx: GraphQLContext,
  expectedRevision: number,
  resumeId?: string | null,
  allowEmptyDefault = false,
) {
  const data = ownerData(ctx);
  const { userId } = data;
  assertRevision(expectedRevision);
  const stored = await data.document(resumeId);
  if (
    (stored?.revision ?? 0) !== expectedRevision ||
    (!stored && (resumeId != null || !allowEmptyDefault))
  )
    documentConflict();
  const document = createPublicCvDocument(
    stored
      ? parseDocumentPayload(
          await ctx.documentCipher.decrypt(stored.payload, userId, stored.version),
          stored.version,
        )
      : createEmptyCvDocument(),
  );
  return {
    data,
    userId,
    values: {
      payload: JSON.stringify(document),
      version: 1,
      displayName: document.profile?.displayName?.trim() || null,
      headline: document.profile?.headline?.trim() || null,
      location:
        document.profile?.contactLocation === undefined
          ? document.profile?.location?.trim() || null
          : null,
      documentRevision: expectedRevision,
      updatedAt: new Date(),
    },
    document,
  };
}

export async function publishCvDocument(
  ctx: GraphQLContext,
  input: {
    expectedRevision: number;
    publicUrlEnabled: boolean;
    expectedPublication?: PublicationState | null;
    resumeId?: string | null;
  },
) {
  return observeOperation("cv.publish", async () => {
    const { data, userId, values, document } = await publicationDocument(
      ctx,
      input.expectedRevision,
      input.resumeId,
    );
    if (
      !(await data.publish(
        values,
        document,
        input.publicUrlEnabled,
        input.expectedPublication,
        input.resumeId,
      ))
    )
      documentConflict();
    return { userId };
  });
}

export async function syncPublishedCvDocument(
  ctx: GraphQLContext,
  input: { expectedRevision: number; expectedShareToken: string; resumeId?: string | null },
) {
  return observeOperation("cv.sync", async () => {
    const { data, userId, values, document } = await publicationDocument(
      ctx,
      input.expectedRevision,
      input.resumeId,
    );
    if (!(await data.syncPublication(values, document, input.expectedShareToken, input.resumeId)))
      documentConflict();
    return { userId };
  });
}

export async function setPublicationResume(
  ctx: GraphQLContext,
  input: {
    resumeId?: string | null;
    expectedResumeId?: string | null;
    expectedPublication?: PublicationState | null;
    expectedRevision?: number | null;
  },
) {
  const data = ownerData(ctx);
  let review = null;
  if (input.expectedPublication) {
    if (input.expectedRevision == null)
      throw validationError("Review the selected résumé before publishing");
    const { values, document } = await publicationDocument(
      ctx,
      input.expectedRevision,
      input.resumeId,
      true,
    );
    review = { values, document, publication: input.expectedPublication };
  }
  if (
    !(await data.setPublicationResume(
      input.resumeId ?? null,
      input.expectedResumeId ?? null,
      review,
    ))
  )
    documentConflict();
  return { userId: data.userId, publicationResumeId: input.resumeId ?? null };
}

export async function loadCvHistory(ctx: GraphQLContext) {
  return ownerData(ctx).history();
}

export async function loadCvRevision(ctx: GraphQLContext, revision: number) {
  const data = ownerData(ctx);
  const { userId } = data;
  const stored = await data.revision(revision);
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

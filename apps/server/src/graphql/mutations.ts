import { and, eq } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { cvDocument, publicCv, user } from "~/db/schema";
import { createShareToken } from "~/share-token";
import { builder } from "./builder";
import type { GraphQLContext } from "./context";
import { CvDocumentInput, PublicCvInput, UsernameInput, validationError } from "./inputs";
import { isValidUsername, normalizeUsername } from "~/validations";
import { CvRef } from "./types";
import { isLanguagePreference } from "~/language-preference";

function requireUserId(ctx: GraphQLContext): string {
  if (!ctx.userId) {
    throw new GraphQLError("Unauthorized", { extensions: { code: "UNAUTHENTICATED" } });
  }
  return ctx.userId;
}

const MAX_CV_DOCUMENT_LENGTH = 1_000_000;
const MAX_PUBLIC_SUMMARY_LENGTH = 160;

function assertCvDocumentInput(input: typeof CvDocumentInput.$inferInput): void {
  if (
    input.version !== 1 ||
    input.payload.length === 0 ||
    input.payload.length > MAX_CV_DOCUMENT_LENGTH
  ) {
    throw validationError("Unsupported CV document");
  }
  try {
    const value: unknown = JSON.parse(input.payload);
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("Invalid document");
    }
  } catch {
    throw validationError("Unsupported CV document");
  }
}

function assertUsername(value: string): void {
  if (!isValidUsername(value)) {
    throw validationError("Invalid username");
  }
}

function normalizePublicSummary(value: string | null | undefined): string | null {
  const normalized = value?.trim() ?? "";
  if (normalized.length > MAX_PUBLIC_SUMMARY_LENGTH) {
    throw validationError("Public CV summary fields must not exceed 160 characters");
  }
  return normalized || null;
}

const UsernameRef = builder.objectRef<{ username: string }>("Username");
UsernameRef.implement({
  fields: (t) => ({ username: t.exposeString("username", { nullable: false }) }),
});

const PreferredLocaleRef = builder.objectRef<{ locale: string }>("PreferredLocale");
PreferredLocaleRef.implement({
  fields: (t) => ({ locale: t.exposeString("locale", { nullable: false }) }),
});

builder.mutationType({
  fields: (t) => ({
    changeUsername: t.field({
      type: UsernameRef,
      args: { input: t.arg({ type: UsernameInput, required: true }) },
      resolve: async (_root, { input }, ctx) => {
        const userId = requireUserId(ctx);
        const username = normalizeUsername(input.username);
        assertUsername(username);
        try {
          await ctx.db
            .update(user)
            .set({ updatedAt: new Date(), username })
            .where(eq(user.id, userId));
        } catch {
          throw new GraphQLError("Username is unavailable", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        return { username };
      },
    }),
    setPreferredLocale: t.field({
      type: PreferredLocaleRef,
      args: { locale: t.arg.string({ required: true }) },
      resolve: async (_root, { locale }, ctx) => {
        const userId = requireUserId(ctx);
        if (!isLanguagePreference(locale)) {
          throw validationError("Unsupported language preference");
        }
        await ctx.db
          .update(user)
          .set({ preferredLocale: locale, updatedAt: new Date() })
          .where(eq(user.id, userId));
        return { locale };
      },
    }),
    saveDocument: t.field({
      type: CvRef,
      args: { input: t.arg({ type: CvDocumentInput, required: true }) },
      resolve: async (_root, { input }, ctx) => {
        const userId = requireUserId(ctx);
        assertCvDocumentInput(input);
        const storedPayload = await ctx.documentCipher.encrypt(
          input.payload,
          userId,
          input.version,
        );
        await ctx.db
          .insert(cvDocument)
          .values({ payload: storedPayload, userId, version: input.version })
          .onConflictDoUpdate({
            target: cvDocument.userId,
            set: { payload: storedPayload, version: input.version },
          });
        return { userId };
      },
    }),
    publishCv: t.field({
      type: CvRef,
      args: { input: t.arg({ type: PublicCvInput, required: true }) },
      resolve: async (_root, { input }, ctx) => {
        const userId = requireUserId(ctx);
        if (input.payload.length === 0 || input.payload.length > 1_000_000) {
          throw validationError("Public CV payload must be between 1 and 1000000 characters");
        }
        const summary = {
          displayName: normalizePublicSummary(input.displayName),
          headline: normalizePublicSummary(input.headline),
          location: normalizePublicSummary(input.location),
        };
        await ctx.db
          .insert(publicCv)
          .values({ shareToken: createShareToken(), userId, ...input, ...summary })
          .onConflictDoUpdate({
            target: publicCv.userId,
            // Keep the existing token so links already shared stay valid.
            set: { ...input, ...summary },
          });
        return { userId };
      },
    }),
    setCvDiscoverability: t.field({
      type: CvRef,
      args: { discoverable: t.arg.boolean({ required: true }) },
      resolve: async (_root, { discoverable }, ctx) => {
        const userId = requireUserId(ctx);
        const result = await ctx.db
          .update(publicCv)
          .set({ discoverable })
          // A CV that is not reachable at its username cannot be listed in the directory.
          .where(
            discoverable
              ? and(eq(publicCv.userId, userId), eq(publicCv.publicUrlEnabled, true))
              : eq(publicCv.userId, userId),
          );
        if (!result.meta.changes) {
          throw new GraphQLError("Publish the CV before enabling discovery", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        return { userId };
      },
    }),
    setCvPublicUrl: t.field({
      type: CvRef,
      args: { enabled: t.arg.boolean({ required: true }) },
      resolve: async (_root, { enabled }, ctx) => {
        const userId = requireUserId(ctx);
        const result = await ctx.db
          .update(publicCv)
          // Explore listings are public by definition, so hiding the URL leaves the directory.
          .set(
            enabled ? { publicUrlEnabled: true } : { discoverable: false, publicUrlEnabled: false },
          )
          .where(eq(publicCv.userId, userId));
        if (!result.meta.changes) {
          throw new GraphQLError("Publish the CV before changing its address", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        return { userId };
      },
    }),
    rotateCvShareToken: t.field({
      type: CvRef,
      resolve: async (_root, _args, ctx) => {
        const userId = requireUserId(ctx);
        const result = await ctx.db
          .update(publicCv)
          .set({ shareToken: createShareToken() })
          .where(eq(publicCv.userId, userId));
        if (!result.meta.changes) {
          throw new GraphQLError("Publish the CV before creating a share link", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        return { userId };
      },
    }),
    unpublishCv: t.field({
      type: CvRef,
      resolve: async (_root, _args, ctx) => {
        const userId = requireUserId(ctx);
        await ctx.db.delete(publicCv).where(eq(publicCv.userId, userId));
        return { userId };
      },
    }),
  }),
});

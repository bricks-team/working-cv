import { publishCvDocument, saveCvDocument, syncPublishedCvDocument } from "~/cv-documents";
import { and, eq } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { publicCv, user } from "~/db/schema";
import { createShareToken } from "~/share-token";
import { builder } from "./builder";
import type { GraphQLContext } from "./context";
import {
  CvDocumentInput,
  PublicCvInput,
  SyncPublishedCvInput,
  UsernameInput,
  validationError,
} from "./inputs";
import { isValidUsername, normalizeUsername } from "@working-cv/username";
import { CvRef } from "./types";
import { isLanguagePreference } from "~/language-preference";

function requireUserId(ctx: GraphQLContext): string {
  if (!ctx.userId) {
    throw new GraphQLError("Unauthorized", { extensions: { code: "UNAUTHENTICATED" } });
  }
  return ctx.userId;
}

function assertUsername(value: string): void {
  if (!isValidUsername(value)) {
    throw validationError("Invalid username");
  }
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
      resolve: (_root, { input }, ctx) => saveCvDocument(ctx, input),
    }),
    publishCv: t.field({
      type: CvRef,
      args: { input: t.arg({ type: PublicCvInput, required: true }) },
      resolve: (_root, { input }, ctx) => publishCvDocument(ctx, input),
    }),
    syncPublishedCv: t.field({
      type: CvRef,
      args: { input: t.arg({ type: SyncPublishedCvInput, required: true }) },
      resolve: (_root, { input }, ctx) => syncPublishedCvDocument(ctx, input),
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

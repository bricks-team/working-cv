import { publishCvDocument, saveCvDocument, syncPublishedCvDocument } from "~/cv-documents";
import { GraphQLError } from "graphql";
import { ownerData } from "~/db/owner-data";
import { builder } from "./builder";
import {
  CvDocumentInput,
  PublicCvInput,
  SyncPublishedCvInput,
  UsernameInput,
  validationError,
} from "./inputs";
import { isValidUsername, normalizeUsername } from "@working-cv/username";
import { CvRef } from "./types";
import { loadCv } from "./data";
import { isLanguagePreference } from "~/language-preference";

function assertUsername(value: string): void {
  if (!isValidUsername(value)) {
    throw validationError("Invalid username");
  }
}

builder.mutationType({
  fields: (t) => ({
    changeUsername: t.field({
      type: CvRef,
      args: { input: t.arg({ type: UsernameInput, required: true }) },
      resolve: async (_root, { input }, ctx) => {
        const data = ownerData(ctx);
        const username = normalizeUsername(input.username);
        assertUsername(username);
        try {
          await data.updateProfile({ username });
        } catch {
          throw new GraphQLError("Username is unavailable", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        return loadCv(ctx);
      },
    }),
    setPreferredLocale: t.field({
      type: CvRef,
      args: { locale: t.arg.string({ required: true }) },
      resolve: async (_root, { locale }, ctx) => {
        const data = ownerData(ctx);
        if (!isLanguagePreference(locale)) {
          throw validationError("Unsupported language preference");
        }
        await data.updateProfile({ preferredLocale: locale });
        return loadCv(ctx);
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
        const data = ownerData(ctx);
        const result = await data.setDiscoverability(discoverable);
        if (!result.meta.changes) {
          throw new GraphQLError("Publish the CV before enabling discovery", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        return { userId: data.userId };
      },
    }),
    rotateCvShareToken: t.field({
      type: CvRef,
      resolve: async (_root, _args, ctx) => {
        const data = ownerData(ctx);
        const result = await data.rotateShareToken();
        if (!result.meta.changes) {
          throw new GraphQLError("Publish the CV before creating a share link", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        return { userId: data.userId };
      },
    }),
    unpublishCv: t.field({
      type: CvRef,
      resolve: async (_root, _args, ctx) => {
        const data = ownerData(ctx);
        await data.unpublish();
        return { userId: data.userId };
      },
    }),
  }),
});

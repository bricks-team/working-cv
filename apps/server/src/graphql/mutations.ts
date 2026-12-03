import {
  publishCvDocument,
  saveCvDocument,
  setPublicationResume,
  syncPublishedCvDocument,
} from "~/cv-documents";
import { ownerData } from "~/db/owner-data";
import { builder } from "./builder";
import {
  CvDocumentInput,
  PublicCvInput,
  PublicationResumeInput,
  SyncPublishedCvInput,
  UsernameInput,
  validationError,
} from "./inputs";
import { isValidUsername, normalizeUsername } from "@working-cv/username";
import { CvRef } from "./types";
import { isLanguagePreference } from "~/language-preference";

builder.mutationType({
  fields: (t) => ({
    changeUsername: t.field({
      type: CvRef,
      args: { input: t.arg({ type: UsernameInput, required: true }) },
      resolve: async (_root, { input }, ctx) => {
        const data = ownerData(ctx);
        const username = normalizeUsername(input.username);
        if (!isValidUsername(username)) throw validationError("Invalid username");
        const profile = await data.updateProfile({ username });
        if (!profile && (await data.profile())) throw validationError("Username is unavailable");
        return profile;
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
        return data.updateProfile({ preferredLocale: locale });
      },
    }),
    saveDocument: t.field({
      type: CvRef,
      args: { input: t.arg({ type: CvDocumentInput, required: true }), resumeId: t.arg.id() },
      resolve: (_root, { input, resumeId }, ctx) => saveCvDocument(ctx, { ...input, resumeId }),
    }),
    publishCv: t.field({
      type: CvRef,
      args: { input: t.arg({ type: PublicCvInput, required: true }) },
      resolve: (_root, { input }, ctx) => publishCvDocument(ctx, input),
    }),
    setPublicationResume: t.field({
      type: CvRef,
      args: { input: t.arg({ type: PublicationResumeInput, required: true }) },
      resolve: (_root, { input }, ctx) => setPublicationResume(ctx, input),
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
          throw validationError("Publish the CV before enabling discovery");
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
          throw validationError("Publish the CV before creating a share link");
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

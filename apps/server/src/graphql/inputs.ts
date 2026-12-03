import { GraphQLError } from "graphql";
import { builder } from "./builder";

export function validationError(message: string): GraphQLError {
  return new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });
}

export const CvDocumentInput = builder.inputType("CvDocumentInput", {
  fields: (t) => ({
    expectedRevision: t.int({ required: true }),
    payload: t.string({ required: true }),
    version: t.int({ required: true }),
  }),
});

const PublicationStateInput = builder.inputType("PublicationStateInput", {
  fields: (t) => ({
    shareToken: t.string(),
    publicUrlEnabled: t.boolean({ required: true }),
  }),
});

export const PublicCvInput = builder.inputType("PublicCvInput", {
  fields: (t) => ({
    resumeId: t.id(),
    expectedRevision: t.int({ required: true }),
    expectedPublication: t.field({ type: PublicationStateInput }),
    publicUrlEnabled: t.boolean({ required: true }),
  }),
});

export const SyncPublishedCvInput = builder.inputType("SyncPublishedCvInput", {
  fields: (t) => ({
    resumeId: t.id(),
    expectedRevision: t.int({ required: true }),
    expectedShareToken: t.string({ required: true }),
  }),
});

export const PublicationResumeInput = builder.inputType("PublicationResumeInput", {
  fields: (t) => ({
    resumeId: t.id(),
    expectedResumeId: t.id(),
    expectedRevision: t.int(),
    expectedPublication: t.field({ type: PublicationStateInput }),
  }),
});

export const UsernameInput = builder.inputType("UsernameInput", {
  fields: (t) => ({
    username: t.string({ required: true }),
  }),
});

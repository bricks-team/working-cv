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

export const PublicCvInput = builder.inputType("PublicCvInput", {
  fields: (t) => ({
    expectedRevision: t.int({ required: true }),
    publicUrlEnabled: t.boolean(),
  }),
});

export const UsernameInput = builder.inputType("UsernameInput", {
  fields: (t) => ({
    username: t.string({ required: true }),
  }),
});

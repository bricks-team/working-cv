import { GraphQLError } from "graphql";
import { builder } from "./builder";

export function validationError(message: string): GraphQLError {
  return new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });
}

export const CvDocumentInput = builder.inputType("CvDocumentInput", {
  fields: (t) => ({
    payload: t.string({ required: true }),
    version: t.int({ required: true }),
  }),
});

export const PublicCvInput = builder.inputType("PublicCvInput", {
  fields: (t) => ({
    displayName: t.string(),
    headline: t.string(),
    location: t.string(),
    payload: t.string({ required: true }),
    /** Omitted on a routine save so the stored visibility is left alone. */
    publicUrlEnabled: t.boolean(),
    version: t.int({ required: true }),
  }),
});

export const UsernameInput = builder.inputType("UsernameInput", {
  fields: (t) => ({
    username: t.string({ required: true }),
  }),
});

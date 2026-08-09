import { GraphQLError } from "graphql";
import { builder } from "./builder";

export function validationError(message: string): GraphQLError {
  return new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });
}

export const EncryptedDocumentInput = builder.inputType("EncryptedDocumentInput", {
  fields: (t) => ({
    algorithm: t.string({ required: true }),
    ciphertext: t.string({ required: true }),
    nonce: t.string({ required: true }),
    schemaVersion: t.int({ required: true }),
    version: t.int({ required: true }),
  }),
});

export const PublicCvInput = builder.inputType("PublicCvInput", {
  fields: (t) => ({
    displayName: t.string(),
    headline: t.string(),
    location: t.string(),
    payload: t.string({ required: true }),
    version: t.int({ required: true }),
  }),
});

export const UsernameInput = builder.inputType("UsernameInput", {
  fields: (t) => ({
    username: t.string({ required: true }),
  }),
});

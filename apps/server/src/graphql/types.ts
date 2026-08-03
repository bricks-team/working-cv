import { builder } from "./builder";
import {
  type AccountRecoverySource,
  type CvSource,
  type EncryptedDocumentSource,
  type PublicCvSource,
  loadAccountRecovery,
  loadEncryptedDocument,
  loadPublicCv,
  loadPublicCvByUsername,
} from "./data";

const EncryptedDocumentRef = builder.objectRef<EncryptedDocumentSource>("EncryptedDocument");
EncryptedDocumentRef.implement({
  fields: (t) => ({
    algorithm: t.exposeString("algorithm", { nullable: false }),
    ciphertext: t.exposeString("ciphertext", { nullable: false }),
    nonce: t.exposeString("nonce", { nullable: false }),
    schemaVersion: t.exposeInt("schemaVersion", { nullable: false }),
    version: t.exposeInt("version", { nullable: false }),
  }),
});

const PublicCvRef = builder.objectRef<PublicCvSource>("PublicCv");
PublicCvRef.implement({
  fields: (t) => ({
    payload: t.exposeString("payload"),
    version: t.exposeInt("version"),
  }),
});

const AccountRecoveryRef = builder.objectRef<AccountRecoverySource>("AccountRecovery");
AccountRecoveryRef.implement({
  fields: (t) => ({
    available: t.exposeBoolean("available", { nullable: false }),
    enabled: t.exposeBoolean("enabled", { nullable: false }),
  }),
});

const unavailableAccountRecovery: AccountRecoverySource = {
  available: false,
  enabled: false,
};

export const CvRef = builder.objectRef<CvSource>("Cv");
builder.node(CvRef, {
  id: { resolve: (parent) => parent.userId },
  loadOne: (id, ctx) => (ctx.userId === id ? { userId: id } : null),
  fields: (t) => ({
    encryptedDocument: t.field({
      type: EncryptedDocumentRef,
      nullable: true,
      resolve: (parent, _args, ctx) =>
        ctx.userId === parent.userId ? loadEncryptedDocument(ctx, parent.userId) : null,
    }),
    accountRecovery: t.field({
      type: AccountRecoveryRef,
      nullable: false,
      resolve: (parent, _args, ctx) =>
        ctx.userId === parent.userId
          ? loadAccountRecovery(ctx, parent.userId)
          : unavailableAccountRecovery,
    }),
    publicSnapshot: t.field({
      type: PublicCvRef,
      nullable: true,
      resolve: (parent, _args, ctx) => loadPublicCv(ctx, parent.userId),
    }),
    canonicalUsername: t.exposeString("canonicalUsername", { nullable: true }),
    redirected: t.boolean({ nullable: false, resolve: (parent) => parent.redirected ?? false }),
  }),
});

builder.queryType({
  fields: (t) => ({
    viewer: t.field({
      type: CvRef,
      nullable: true,
      resolve: (_root, _args, ctx) => (ctx.userId ? { userId: ctx.userId } : null),
    }),
    cvByUsername: t.field({
      type: CvRef,
      nullable: true,
      args: { username: t.arg.string({ required: true }) },
      resolve: (_root, args, ctx) => loadPublicCvByUsername(ctx, args.username),
    }),
  }),
});

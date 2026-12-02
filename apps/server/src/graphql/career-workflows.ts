import { ownerData, requireOwnerId } from "~/db/owner-data";
import type { cvVariant } from "~/db/schema";
import { restoreBackupDocument } from "~/account-backup";
import { CvDocumentInput } from "./inputs";
import { builder } from "./builder";
import { CvDocumentRef, CvRef } from "./types";
import { loadCvHistory, loadCvRevision, restoreCvRevision } from "~/cv-documents";
import { applyCvVariant, deleteCvVariant, listCvVariants, saveCvVariant } from "~/cv-variants";
import {
  listRuntimeOAuthConnections,
  revokeRuntimeOAuthConnection,
  type OAuthConnection,
} from "~/oauth-connections";

const HistoryRef =
  builder.objectRef<Awaited<ReturnType<typeof loadCvHistory>>[number]>("CvRevisionSummary");
HistoryRef.implement({
  fields: (t) => ({
    revision: t.exposeInt("revision", { nullable: false }),
    createdAt: t.string({ nullable: false, resolve: (entry) => entry.createdAt.toISOString() }),
    source: t.exposeString("source", { nullable: false }),
  }),
});

const VariantRef = builder.objectRef<
  Awaited<ReturnType<typeof listCvVariants>>[number] | typeof cvVariant.$inferSelect
>("CvVariant");
VariantRef.implement({
  fields: (t) => ({
    id: t.exposeID("id", { nullable: false }),
    name: t.exposeString("name", { nullable: false }),
    locale: t.exposeString("locale", { nullable: false }),
    updatedAt: t.string({ nullable: false, resolve: (entry) => entry.updatedAt.toISOString() }),
    pdfOptions: t.exposeString("pdfOptions"),
    payload: t.string({
      resolve: async (entry, _, ctx) => {
        const data = ownerData(ctx);
        const stored = "payload" in entry ? entry : await data.variant(entry.id);
        return stored
          ? ctx.documentCipher.decrypt(stored.payload, data.userId, stored.version)
          : null;
      },
    }),
  }),
});

const ConnectionRef = builder.objectRef<OAuthConnection>("OAuthConnection");
ConnectionRef.implement({
  fields: (t) => ({
    id: t.exposeID("id", { nullable: false }),
    clientName: t.exposeString("clientName", { nullable: false }),
    createdAt: t.exposeString("createdAt", { nullable: false }),
    expiresAt: t.exposeString("expiresAt"),
    lastUsedAt: t.exposeString("lastUsedAt"),
    scopes: t.exposeStringList("scopes", { nullable: false }),
  }),
});

builder.objectFields(CvRef, (t) => ({
  history: t.field({
    type: [HistoryRef],
    nullable: false,
    resolve: (owner, _, ctx) => (owner.userId === ctx.userId ? loadCvHistory(ctx) : []),
  }),
  savedVersions: t.field({
    type: [VariantRef],
    nullable: false,
    resolve: (owner, _, ctx) => (owner.userId === ctx.userId ? listCvVariants(ctx) : []),
  }),
  connections: t.field({
    type: [ConnectionRef],
    nullable: false,
    resolve: (owner, _, ctx) =>
      owner.userId === ctx.userId ? listRuntimeOAuthConnections(ctx.bindings, owner.userId) : [],
  }),
}));

builder.queryField("cvVariant", (t) =>
  t.field({
    type: VariantRef,
    args: { id: t.arg.id({ required: true }) },
    resolve: (_, { id }, ctx) => ownerData(ctx).variant(String(id)),
  }),
);

builder.queryField("cvRevision", (t) =>
  t.field({
    type: CvDocumentRef,
    args: { revision: t.arg.int({ required: true }) },
    resolve: (_, { revision }, ctx) => loadCvRevision(ctx, revision),
  }),
);

builder.mutationFields((t) => ({
  restoreBackupDocument: t.field({
    type: CvRef,
    args: { input: t.arg({ type: CvDocumentInput, required: true }) },
    resolve: (_, { input }, ctx) => restoreBackupDocument(ctx, input),
  }),
  restoreCvRevision: t.field({
    type: CvRef,
    args: {
      revision: t.arg.int({ required: true }),
      expectedRevision: t.arg.int({ required: true }),
    },
    resolve: (_, args, ctx) => restoreCvRevision(ctx, args.revision, args.expectedRevision),
  }),
  saveCvVariant: t.field({
    type: CvRef,
    args: {
      id: t.arg.id(),
      copyFromId: t.arg.id(),
      name: t.arg.string({ required: true }),
      locale: t.arg.string({ required: true }),
      expectedRevision: t.arg.int(),
      pdfOptions: t.arg.string(),
    },
    resolve: async (_, args, ctx) => {
      await saveCvVariant(ctx, args);
      return { userId: requireOwnerId(ctx) };
    },
  }),
  applyCvVariant: t.field({
    type: CvRef,
    args: { id: t.arg.id({ required: true }), expectedRevision: t.arg.int({ required: true }) },
    resolve: (_, args, ctx) => applyCvVariant(ctx, String(args.id), args.expectedRevision),
  }),
  deleteCvVariant: t.field({
    type: CvRef,
    args: { id: t.arg.id({ required: true }) },
    resolve: async (_, args, ctx) => {
      await deleteCvVariant(ctx, String(args.id));
      return { userId: requireOwnerId(ctx) };
    },
  }),
  revokeOAuthConnection: t.field({
    type: CvRef,
    args: { id: t.arg.id({ required: true }) },
    resolve: async (_, args, ctx) => {
      const userId = requireOwnerId(ctx);
      await revokeRuntimeOAuthConnection(ctx.bindings, userId, String(args.id));
      return { userId };
    },
  }),
}));

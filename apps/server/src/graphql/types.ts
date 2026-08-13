import { builder } from "./builder";
import {
  type AccountRecoverySource,
  type CvSource,
  type CompanySearchResultSource,
  type SchoolSearchResultSource,
  type EncryptedDocumentSource,
  type PublicCvSource,
  type PublicCvListingPageSource,
  type PublicCvListingSource,
  loadAccountRecovery,
  loadEncryptedDocument,
  loadPublicCv,
  loadPublicCvByUsername,
  loadDiscoverableCvs,
  searchCompanies,
  searchSchools,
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
    discoverable: t.exposeBoolean("discoverable", { nullable: false }),
    payload: t.exposeString("payload", { nullable: false }),
    version: t.exposeInt("version", { nullable: false }),
  }),
});

const PublicCvListingRef = builder.objectRef<PublicCvListingSource>("PublicCvListing");
PublicCvListingRef.implement({
  fields: (t) => ({
    avatarUrl: t.exposeString("avatarUrl", { nullable: true }),
    displayName: t.exposeString("displayName", { nullable: true }),
    headline: t.exposeString("headline", { nullable: true }),
    location: t.exposeString("location", { nullable: true }),
    username: t.exposeString("username", { nullable: false }),
  }),
});

const PublicCvListingPageRef = builder.objectRef<PublicCvListingPageSource>("PublicCvListingPage");
PublicCvListingPageRef.implement({
  fields: (t) => ({
    items: t.field({
      type: [PublicCvListingRef],
      nullable: false,
      resolve: (source) => source.items,
    }),
    nextCursor: t.exposeString("nextCursor", { nullable: true }),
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

const CompanySearchResultRef = builder.objectRef<CompanySearchResultSource>("CompanySearchResult");
CompanySearchResultRef.implement({
  fields: (t) => ({
    englishName: t.exposeString("englishName", { nullable: false }),
    id: t.exposeString("id", { nullable: false }),
    localName: t.exposeString("localName", { nullable: false }),
    logoUrl: t.exposeString("logoUrl", { nullable: true }),
    name: t.exposeString("name", { nullable: false }),
    websiteUrl: t.exposeString("websiteUrl", { nullable: false }),
  }),
});

const SchoolSearchResultRef = builder.objectRef<SchoolSearchResultSource>("SchoolSearchResult");
SchoolSearchResultRef.implement({
  fields: (t) => ({
    englishName: t.exposeString("englishName", { nullable: false }),
    id: t.exposeString("id", { nullable: false }),
    localName: t.exposeString("localName", { nullable: false }),
    name: t.exposeString("name", { nullable: false }),
    websiteUrl: t.exposeString("websiteUrl", { nullable: false }),
  }),
});

export const CvRef = builder.objectRef<CvSource>("Cv");
builder.node(CvRef, {
  id: { resolve: (parent) => parent.userId },
  loadOne: (id, ctx) => (ctx.userId === id ? { userId: id } : null),
  fields: (t) => ({
    avatarUrl: t.exposeString("avatarUrl", { nullable: true }),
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
      resolve: (parent, _args, ctx) => parent.publicSnapshot ?? loadPublicCv(ctx, parent.userId),
    }),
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
    discoverableCvs: t.field({
      type: PublicCvListingPageRef,
      nullable: false,
      args: {
        cursor: t.arg.string(),
        limit: t.arg.int({ defaultValue: 24 }),
      },
      resolve: (_root, args, ctx) => loadDiscoverableCvs(ctx, args.cursor, args.limit ?? 24),
    }),
    companies: t.field({
      type: [CompanySearchResultRef],
      nullable: false,
      args: {
        locale: t.arg.string({ defaultValue: "en" }),
        limit: t.arg.int({ defaultValue: 8 }),
        search: t.arg.string({ required: true }),
      },
      resolve: (_root, args, ctx) =>
        searchCompanies(ctx, args.search, args.locale ?? "en", args.limit ?? 8),
    }),
    schools: t.field({
      type: [SchoolSearchResultRef],
      nullable: false,
      args: {
        locale: t.arg.string({ defaultValue: "en" }),
        limit: t.arg.int({ defaultValue: 8 }),
        search: t.arg.string({ required: true }),
      },
      resolve: (_root, args, ctx) =>
        searchSchools(ctx, args.search, args.locale ?? "en", args.limit ?? 8),
    }),
  }),
});

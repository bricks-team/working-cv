import { builder } from "./builder";
import { isShareToken } from "~/cv/share-token";
import { ownerData } from "~/db/owner-data";
import {
  DEFAULT_VIEW_STATS_DAYS,
  utcHour,
  type CvViewBreakdownRow,
  resolveViewStatsHours,
  resolveViewStatsRange,
  type CvViewDay,
  type CvViewHour,
} from "~/analytics/cv-views";
import {
  type CvDocumentSource,
  type CvSource,
  type CompanySearchResultSource,
  type SchoolSearchResultSource,
  type PublicCvSource,
  type PublicCvListingPageSource,
  type PublicCvListingSource,
  loadCvDocument,
  loadOwnerPublication,
  loadPublicCvByShareToken,
  loadPublicCvByUsername,
  loadDiscoverableCvs,
  loadRecentCvs,
  searchCompanies,
  searchSchools,
} from "./data";

interface CvViewStatsSource {
  asOf: string;
  from: string;
  to: string;
  hourly: boolean;
  data: ReturnType<typeof ownerData>;
  breakdown?: Promise<CvViewBreakdownRow[]>;
  days?: Promise<CvViewDay[]>;
  hours?: Promise<CvViewHour[]>;
  totalViews?: Promise<number>;
  windowUniques?: Promise<number>;
}

function viewStatsDays(source: CvViewStatsSource) {
  return (source.days ??= source.data.viewDays(source.from, source.to));
}

const CvViewDayRef = builder.objectRef<CvViewDay>("CvViewDay");
CvViewDayRef.implement({
  fields: (t) => ({
    day: t.exposeString("day", { nullable: false }),
    uniques: t.exposeInt("uniques", { nullable: false }),
    views: t.exposeInt("views", { nullable: false }),
  }),
});

const CvViewHourRef = builder.objectRef<CvViewHour>("CvViewHour");
CvViewHourRef.implement({
  fields: (t) => ({
    hour: t.exposeString("hour", { nullable: false }),
    uniques: t.exposeInt("uniques", { nullable: false }),
    views: t.exposeInt("views", { nullable: false }),
  }),
});

const CvViewBreakdownRef = builder.objectRef<CvViewBreakdownRow>("CvViewBreakdown");
CvViewBreakdownRef.implement({
  fields: (t) => ({
    dimension: t.exposeString("dimension", { nullable: false }),
    value: t.exposeString("value", { nullable: false }),
    views: t.exposeInt("views", { nullable: false }),
  }),
});

const CvViewStatsRef = builder.objectRef<CvViewStatsSource>("CvViewStats");
CvViewStatsRef.implement({
  fields: (t) => ({
    asOf: t.exposeString("asOf", { nullable: false }),
    breakdown: t.field({
      type: [CvViewBreakdownRef],
      nullable: false,
      resolve: (source) => (source.breakdown ??= source.data.viewBreakdown(source.from, source.to)),
    }),
    days: t.field({
      type: [CvViewDayRef],
      nullable: false,
      resolve: (source) => (source.hourly ? [] : viewStatsDays(source)),
    }),
    from: t.exposeString("from", { nullable: false }),
    hours: t.field({
      type: [CvViewHourRef],
      nullable: false,
      resolve: (source) =>
        source.hourly ? (source.hours ??= source.data.viewHours(source.from, source.to)) : [],
    }),
    to: t.exposeString("to", { nullable: false }),
    totalViews: t.int({
      nullable: false,
      resolve: (source) => (source.totalViews ??= source.data.viewTotal()),
    }),
    windowUniques: t.int({
      nullable: false,
      resolve: (source) =>
        (source.windowUniques ??= source.hourly
          ? source.data.viewWindowUniques(source.from, source.to)
          : viewStatsDays(source).then((days) =>
              days.reduce((total, entry) => total + entry.uniques, 0),
            )),
    }),
  }),
});

export const CvDocumentRef = builder.objectRef<CvDocumentSource>("CvDocument");
CvDocumentRef.implement({
  fields: (t) => ({
    payload: t.exposeString("payload", { nullable: false }),
    revision: t.exposeInt("revision", { nullable: false }),
    version: t.exposeInt("version", { nullable: false }),
  }),
});

const PublicCvRef = builder.objectRef<PublicCvSource>("PublicCv");
PublicCvRef.implement({
  fields: (t) => ({
    documentRevision: t.exposeInt("documentRevision", { nullable: false }),
    discoverable: t.exposeBoolean("discoverable", { nullable: false }),
    payload: t.exposeString("payload", { nullable: false }),
    publicUrlEnabled: t.exposeBoolean("publicUrlEnabled", { nullable: false }),
    version: t.exposeInt("version", { nullable: false }),
  }),
});

const PublicCvListingRef = builder.objectRef<PublicCvListingSource>("PublicCvListing");
PublicCvListingRef.implement({
  fields: (t) => ({
    avatarUrl: t.exposeString("avatarUrl", { nullable: true }),
    displayName: t.exposeString("displayName", { nullable: true }),
    headline: t.exposeString("headline", { nullable: true }),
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
  loadOne: (id, ctx) => (ctx.userId === id ? ownerData(ctx).profile() : null),
  fields: (t) => ({
    avatarUrl: t.string({
      nullable: true,
      resolve: async (parent, _args, ctx) =>
        parent.avatarUrl === undefined && parent.userId === ctx.userId
          ? (await ownerData(ctx).profile())?.avatarUrl
          : parent.avatarUrl,
    }),
    document: t.field({
      type: CvDocumentRef,
      nullable: true,
      args: { resumeId: t.arg.id() },
      resolve: (parent, { resumeId }, ctx) => {
        if (ctx.userId !== parent.userId) return null;
        if (parent.document && (parent.resumeId ?? null) === (resumeId ?? null))
          return parent.document;
        return loadCvDocument(ctx, resumeId);
      },
    }),
    preferredLocale: t.string({
      nullable: true,
      resolve: async (parent, _args, ctx) => {
        if (ctx.userId !== parent.userId) return null;
        return parent.preferredLocale ?? (await ownerData(ctx).profile())?.preferredLocale ?? null;
      },
    }),
    publicationResumeId: t.id({
      nullable: true,
      resolve: async (parent, _args, ctx) => {
        if (ctx.userId !== parent.userId) return null;
        return parent.publicationResumeId !== undefined
          ? parent.publicationResumeId
          : ((await ownerData(ctx).profile())?.publicationResumeId ?? null);
      },
    }),
    publicSnapshot: t.field({
      type: PublicCvRef,
      nullable: true,
      resolve: (parent, _args, ctx) => parent.publicSnapshot ?? loadOwnerPublication(ctx, parent),
    }),
    shareToken: t.field({
      type: "String",
      nullable: true,
      resolve: async (parent, _args, ctx) =>
        (await loadOwnerPublication(ctx, parent))?.shareToken ?? null,
    }),
    username: t.string({
      nullable: true,
      resolve: async (parent, _args, ctx) =>
        parent.username === undefined && parent.userId === ctx.userId
          ? (await ownerData(ctx).profile())?.username
          : parent.username,
    }),
    viewStats: t.field({
      type: CvViewStatsRef,
      nullable: true,
      args: {
        days: t.arg.int({ defaultValue: DEFAULT_VIEW_STATS_DAYS }),
        from: t.arg.string({ required: false }),
        hours: t.arg.int({ required: false }),
        to: t.arg.string({ required: false }),
      },
      resolve: (parent, args, ctx) => {
        if (ctx.userId !== parent.userId) return null;
        const now = new Date();
        const hourly = args.hours != null;
        return {
          ...(hourly
            ? { from: resolveViewStatsHours(args.hours, now).since, to: utcHour(now) }
            : resolveViewStatsRange(args, now)),
          asOf: now.toISOString(),
          hourly,
          data: ownerData(ctx),
        };
      },
    }),
  }),
});

builder.queryType({
  fields: (t) => ({
    viewer: t.field({
      type: CvRef,
      nullable: true,
      resolve: (_root, _args, ctx) => (ctx.userId ? ownerData(ctx).profile() : null),
    }),
    cvByUsername: t.field({
      type: CvRef,
      nullable: true,
      args: { username: t.arg.string({ required: true }) },
      resolve: (_root, args, ctx) => loadPublicCvByUsername(ctx, args.username),
    }),
    cvByShareToken: t.field({
      type: CvRef,
      nullable: true,
      args: { token: t.arg.string({ required: true }) },
      resolve: (_root, args, ctx) =>
        isShareToken(args.token) ? loadPublicCvByShareToken(ctx, args.token) : null,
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
    recentCvs: t.field({
      type: [PublicCvListingRef],
      nullable: false,
      args: { limit: t.arg.int({ defaultValue: 15 }) },
      resolve: (_root, args, ctx) => loadRecentCvs(ctx, args.limit ?? 15),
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

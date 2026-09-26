import { and, asc, desc, eq, gt, gte, inArray, isNull, lt, or, sql } from "drizzle-orm";
import {
  company,
  companyLogo,
  companyName,
  cvDocument,
  publicCv,
  school,
  schoolName,
  user,
} from "~/db/schema";
import { isAccountDeletionRecorded } from "~/account-deletion-ledger";
import type { GraphQLContext } from "./context";

export interface CvSource {
  document?: CvDocumentSource;
  avatarUrl?: string | null;
  publicSnapshot?: PublicCvSource;
  userId: string;
  username?: string | null;
}

export interface CvDocumentSource {
  revision: number;
  payload: string;
  version: number;
}

export interface PublicCvSource {
  documentRevision: number;
  discoverable: boolean;
  payload: string;
  publicUrlEnabled: boolean;
  shareToken?: string | null;
  version: number;
}

export interface PublicCvListingSource {
  avatarUrl?: string | null;
  displayName?: string | null;
  headline?: string | null;
  location?: string | null;
  username: string;
}

export interface PublicCvListingPageSource {
  items: PublicCvListingSource[];
  nextCursor?: string | null;
}

export interface CompanySearchResultSource {
  englishName: string;
  id: string;
  localName: string;
  logoUrl?: string | null;
  name: string;
  websiteUrl: string;
}

export interface SchoolSearchResultSource {
  englishName: string;
  id: string;
  localName: string;
  name: string;
  websiteUrl: string;
}

const supportedDirectoryLocales = new Set(["en", "ko", "ja", "zh-Hans", "zh-Hant"]);

const homeLocaleByCountry: Readonly<Record<string, string>> = {
  CN: "zh-Hans",
  HK: "zh-Hant",
  JP: "ja",
  KR: "ko",
  TW: "zh-Hant",
};

export function normalizeCompanySearch(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("en");
}

export const normalizeSchoolSearch = normalizeCompanySearch;

function groupRowsById<Row>(rows: readonly Row[], getId: (row: Row) => string) {
  const rowsById = new Map<string, Row[]>();
  for (const row of rows) {
    const id = getId(row);
    const groupedRows = rowsById.get(id);
    if (groupedRows) groupedRows.push(row);
    else rowsById.set(id, [row]);
  }
  return rowsById;
}

export async function searchCompanies(
  ctx: GraphQLContext,
  search: string,
  locale: string,
  limit: number,
): Promise<CompanySearchResultSource[]> {
  const query = normalizeCompanySearch(search).slice(0, 80);
  if (query.length < 2) return [];

  const safeLimit = Math.min(Math.max(limit, 1), 8);
  const requestedLocale = supportedDirectoryLocales.has(locale) ? locale : "en";
  const exactMatchRank = sql<number>`CASE WHEN ${companyName.normalizedName} = ${query} OR ${company.normalizedDomain} = ${query} THEN 0 ELSE 1 END`;
  const localeRank = sql<number>`CASE WHEN ${companyName.locale} = ${requestedLocale} THEN 0 ELSE 1 END`;
  const primaryNameRank = sql<number>`CASE WHEN ${companyName.isPrimary} = 1 THEN 0 ELSE 1 END`;
  const matches = await ctx.db
    .select({ companyId: companyName.companyId })
    .from(companyName)
    .innerJoin(company, eq(company.id, companyName.companyId))
    .where(
      and(
        eq(company.status, "active"),
        or(
          and(
            gte(companyName.normalizedName, query),
            lt(companyName.normalizedName, `${query}\uffff`),
          ),
          and(gte(company.normalizedDomain, query), lt(company.normalizedDomain, `${query}\uffff`)),
        ),
      ),
    )
    .orderBy(
      asc(exactMatchRank),
      asc(localeRank),
      asc(primaryNameRank),
      desc(company.searchPriority),
      asc(companyName.normalizedName),
    )
    .limit(safeLimit * 8);
  const companyIds = [...new Set(matches.map(({ companyId }) => companyId))].slice(0, safeLimit);
  if (companyIds.length === 0) return [];

  const rows = await ctx.db
    .select({
      assetUrl: companyLogo.assetUrl,
      companyId: company.id,
      homeCountryCode: company.homeCountryCode,
      isPrimary: companyName.isPrimary,
      locale: companyName.locale,
      name: companyName.name,
      websiteUrl: company.websiteUrl,
    })
    .from(company)
    .innerJoin(companyName, eq(companyName.companyId, company.id))
    .leftJoin(
      companyLogo,
      and(eq(companyLogo.companyId, company.id), gt(companyLogo.nextReviewAt, new Date())),
    )
    .where(inArray(company.id, companyIds));

  const rowsById = groupRowsById(rows, ({ companyId }) => companyId);
  return companyIds.flatMap((companyId) => {
    const companyRows = rowsById.get(companyId) ?? [];
    const first = companyRows[0];
    if (!first) return [];
    const primaryNames = companyRows.filter(({ isPrimary }) => isPrimary);
    const englishName =
      primaryNames.find((name) => name.locale === "en")?.name ?? primaryNames[0]?.name;
    if (!englishName) return [];
    const homeLocale = homeLocaleByCountry[first.homeCountryCode] ?? "en";
    const localName = primaryNames.find((name) => name.locale === homeLocale)?.name ?? englishName;
    const displayName =
      primaryNames.find((name) => name.locale === requestedLocale)?.name ?? localName;
    return [
      {
        englishName,
        id: companyId,
        localName,
        logoUrl: first.assetUrl,
        name: displayName,
        websiteUrl: first.websiteUrl,
      },
    ];
  });
}

export async function searchSchools(
  ctx: GraphQLContext,
  searchValue: string,
  locale: string,
  limit: number,
): Promise<SchoolSearchResultSource[]> {
  const query = normalizeSchoolSearch(searchValue).slice(0, 80);
  if (query.length < 2) return [];

  const safeLimit = Math.min(Math.max(limit, 1), 8);
  const requestedLocale = supportedDirectoryLocales.has(locale) ? locale : "en";
  const exactMatchRank = sql<number>`CASE WHEN ${schoolName.normalizedName} = ${query} OR ${school.normalizedDomain} = ${query} THEN 0 ELSE 1 END`;
  const localeRank = sql<number>`CASE WHEN ${schoolName.locale} = ${requestedLocale} THEN 0 ELSE 1 END`;
  const primaryNameRank = sql<number>`CASE WHEN ${schoolName.isPrimary} = 1 THEN 0 ELSE 1 END`;
  const matches = await ctx.db
    .select({ schoolId: schoolName.schoolId })
    .from(schoolName)
    .innerJoin(school, eq(school.id, schoolName.schoolId))
    .where(
      and(
        eq(school.status, "active"),
        or(
          and(
            gte(schoolName.normalizedName, query),
            lt(schoolName.normalizedName, `${query}\uffff`),
          ),
          and(gte(school.normalizedDomain, query), lt(school.normalizedDomain, `${query}\uffff`)),
        ),
      ),
    )
    .orderBy(
      asc(exactMatchRank),
      asc(localeRank),
      asc(primaryNameRank),
      desc(school.searchPriority),
      asc(schoolName.normalizedName),
    )
    .limit(safeLimit * 8);
  const schoolIds = [...new Set(matches.map(({ schoolId }) => schoolId))].slice(0, safeLimit);
  if (schoolIds.length === 0) return [];

  const rows = await ctx.db
    .select({
      homeCountryCode: school.homeCountryCode,
      isPrimary: schoolName.isPrimary,
      locale: schoolName.locale,
      name: schoolName.name,
      schoolId: school.id,
      websiteUrl: school.websiteUrl,
    })
    .from(school)
    .innerJoin(schoolName, eq(schoolName.schoolId, school.id))
    .where(inArray(school.id, schoolIds));

  const rowsById = groupRowsById(rows, ({ schoolId }) => schoolId);
  return schoolIds.flatMap((schoolId) => {
    const schoolRows = rowsById.get(schoolId) ?? [];
    const first = schoolRows[0];
    if (!first) return [];
    const primaryNames = schoolRows.filter(({ isPrimary }) => isPrimary);
    const englishName =
      primaryNames.find((name) => name.locale === "en")?.name ?? primaryNames[0]?.name;
    if (!englishName) return [];
    const homeLocale = homeLocaleByCountry[first.homeCountryCode] ?? "en";
    const localName = primaryNames.find((name) => name.locale === homeLocale)?.name ?? englishName;
    const displayName =
      primaryNames.find((name) => name.locale === requestedLocale)?.name ?? localName;
    return [
      { englishName, id: schoolId, localName, name: displayName, websiteUrl: first.websiteUrl },
    ];
  });
}

export async function loadCvDocument(ctx: GraphQLContext, userId: string) {
  const storedDocument = await ctx.db.query.cvDocument.findFirst({
    columns: { payload: true, version: true, revision: true },
    where: eq(cvDocument.userId, userId),
  });
  if (!storedDocument) return null;
  return {
    payload: await ctx.documentCipher.decrypt(
      storedDocument.payload,
      userId,
      storedDocument.version,
    ),
    version: storedDocument.version,
    revision: storedDocument.revision,
  };
}

export async function loadCv(ctx: GraphQLContext, userId: string): Promise<CvSource | null> {
  const owner = await ctx.db.query.user.findFirst({
    columns: { id: true, image: true, username: true },
    where: eq(user.id, userId),
  });
  return owner ? { avatarUrl: owner.image, userId: owner.id, username: owner.username } : null;
}

export async function loadPublicCv(ctx: GraphQLContext, userId: string) {
  return ctx.db.query.publicCv.findFirst({
    columns: {
      documentRevision: true,
      discoverable: true,
      payload: true,
      publicUrlEnabled: true,
      shareToken: true,
      version: true,
    },
    where: eq(publicCv.userId, userId),
  });
}

const publicCvColumns = {
  avatarUrl: user.image,
  documentRevision: publicCv.documentRevision,
  discoverable: publicCv.discoverable,
  payload: publicCv.payload,
  publicUrlEnabled: publicCv.publicUrlEnabled,
  shareToken: publicCv.shareToken,
  userId: user.id,
  username: user.username,
  version: publicCv.version,
};

type PublicCvRow = {
  documentRevision: number;
  avatarUrl: string | null;
  discoverable: boolean;
  payload: string;
  publicUrlEnabled: boolean;
  shareToken: string | null;
  userId: string;
  username: string | null;
  version: number;
};

/** The share token stays out of the public view so a reader cannot leak it onward. */
function toCvSource(row: PublicCvRow | undefined): CvSource | null {
  return row
    ? {
        avatarUrl: row.avatarUrl,
        publicSnapshot: {
          documentRevision: row.documentRevision,
          discoverable: row.discoverable,
          payload: row.payload,
          publicUrlEnabled: row.publicUrlEnabled,
          version: row.version,
        },
        userId: row.userId,
        username: row.username,
      }
    : null;
}

export async function loadPublicCvByUsername(
  ctx: GraphQLContext,
  username: string,
): Promise<CvSource | null> {
  const [result] = await ctx.db
    .select(publicCvColumns)
    .from(user)
    .innerJoin(publicCv, eq(publicCv.userId, user.id))
    // An unlisted CV must not answer to its username, only to its share link.
    .where(
      and(
        eq(user.username, username),
        eq(publicCv.publicUrlEnabled, true),
        isNull(user.deletionRequestedAt),
      ),
    )
    .limit(1);
  return result && !(await isAccountDeletionRecorded(ctx.bindings, result.userId))
    ? toCvSource(result)
    : null;
}

export async function loadPublicCvByShareToken(
  ctx: GraphQLContext,
  shareToken: string,
): Promise<CvSource | null> {
  const [result] = await ctx.db
    .select(publicCvColumns)
    .from(publicCv)
    .innerJoin(user, eq(user.id, publicCv.userId))
    .where(and(eq(publicCv.shareToken, shareToken), isNull(user.deletionRequestedAt)))
    .limit(1);
  return result && !(await isAccountDeletionRecorded(ctx.bindings, result.userId))
    ? toCvSource(result)
    : null;
}

const publicCvListingColumns = {
  userId: user.id,
  avatarUrl: user.image,
  displayName: publicCv.displayName,
  headline: publicCv.headline,
  location: publicCv.location,
  username: user.username,
};

function toListings(
  rows: readonly { username: string | null }[],
): (PublicCvListingSource & { username: string })[] {
  return rows.filter((row): row is typeof row & { username: string } => Boolean(row.username));
}

export async function loadDiscoverableCvs(
  ctx: GraphQLContext,
  cursor: string | null | undefined,
  limit: number,
): Promise<PublicCvListingPageSource> {
  const safeLimit = Math.min(Math.max(limit, 1), 24);
  const rows = await ctx.db
    .select(publicCvListingColumns)
    .from(publicCv)
    .innerJoin(user, eq(user.id, publicCv.userId))
    .where(
      and(
        isNull(user.deletionRequestedAt),
        eq(publicCv.discoverable, true),
        eq(publicCv.publicUrlEnabled, true),
        cursor ? gt(user.username, cursor) : undefined,
      ),
    )
    .orderBy(asc(user.username))
    .limit(safeLimit + 1);
  const visibleRows = await Promise.all(
    rows
      .slice(0, safeLimit)
      .map(async (row) =>
        (await isAccountDeletionRecorded(ctx.bindings, row.userId)) ? null : row,
      ),
  );
  const items = toListings(visibleRows.filter((row) => row !== null));
  return {
    items,
    nextCursor: rows.length > safeLimit ? (rows.at(safeLimit - 1)?.username ?? null) : null,
  };
}

/** Explore shows a short, freshly updated sample rather than a browsable index. */
export async function loadRecentCvs(
  ctx: GraphQLContext,
  limit: number,
): Promise<PublicCvListingSource[]> {
  const rows = await ctx.db
    .select(publicCvListingColumns)
    .from(publicCv)
    .innerJoin(user, eq(user.id, publicCv.userId))
    .where(
      and(
        eq(publicCv.discoverable, true),
        eq(publicCv.publicUrlEnabled, true),
        isNull(user.deletionRequestedAt),
      ),
    )
    .orderBy(desc(publicCv.updatedAt))
    .limit(Math.min(Math.max(limit, 1), 24));
  const visibleRows = await Promise.all(
    rows.map(async (row) =>
      (await isAccountDeletionRecorded(ctx.bindings, row.userId)) ? null : row,
    ),
  );
  return toListings(visibleRows.filter((row) => row !== null));
}

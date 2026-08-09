import { and, asc, eq, gt } from "drizzle-orm";
import { accountRecoveryKey, encryptedCvDocument, publicCv, user } from "~/db/schema";
import type { GraphQLContext } from "./context";

export interface CvSource {
  avatarUrl?: string | null;
  publicSnapshot?: PublicCvSource;
  userId: string;
}

export interface EncryptedDocumentSource {
  algorithm: string;
  ciphertext: string;
  nonce: string;
  schemaVersion: number;
  version: number;
}

export interface PublicCvSource {
  discoverable: boolean;
  payload: string;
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

export interface AccountRecoverySource {
  available: boolean;
  enabled: boolean;
}

export async function loadEncryptedDocument(ctx: GraphQLContext, userId: string) {
  return ctx.db.query.encryptedCvDocument.findFirst({
    columns: {
      algorithm: true,
      ciphertext: true,
      nonce: true,
      schemaVersion: true,
      version: true,
    },
    where: eq(encryptedCvDocument.userId, userId),
  });
}

export async function loadPublicCv(ctx: GraphQLContext, userId: string) {
  return ctx.db.query.publicCv.findFirst({
    columns: { discoverable: true, payload: true, version: true },
    where: eq(publicCv.userId, userId),
  });
}

export async function loadAccountRecovery(
  ctx: GraphQLContext,
  userId: string,
): Promise<AccountRecoverySource> {
  const available = Boolean(ctx.accountRecoveryKek);
  const row = await ctx.db.query.accountRecoveryKey.findFirst({
    where: eq(accountRecoveryKey.userId, userId),
    columns: { userId: true },
  });
  return { available, enabled: Boolean(row) };
}

export async function loadPublicCvByUsername(
  ctx: GraphQLContext,
  username: string,
): Promise<CvSource | null> {
  const [result] = await ctx.db
    .select({
      avatarUrl: user.image,
      discoverable: publicCv.discoverable,
      payload: publicCv.payload,
      userId: user.id,
      version: publicCv.version,
    })
    .from(user)
    .innerJoin(publicCv, eq(publicCv.userId, user.id))
    .where(eq(user.username, username))
    .limit(1);
  return result
    ? {
        avatarUrl: result.avatarUrl,
        publicSnapshot: {
          discoverable: result.discoverable,
          payload: result.payload,
          version: result.version,
        },
        userId: result.userId,
      }
    : null;
}

export async function loadDiscoverableCvs(
  ctx: GraphQLContext,
  cursor: string | null | undefined,
  limit: number,
): Promise<PublicCvListingPageSource> {
  const safeLimit = Math.min(Math.max(limit, 1), 24);
  const rows = await ctx.db
    .select({
      avatarUrl: user.image,
      displayName: publicCv.displayName,
      headline: publicCv.headline,
      location: publicCv.location,
      username: user.username,
    })
    .from(publicCv)
    .innerJoin(user, eq(user.id, publicCv.userId))
    .where(and(eq(publicCv.discoverable, true), cursor ? gt(user.username, cursor) : undefined))
    .orderBy(asc(user.username))
    .limit(safeLimit + 1);
  const items = rows
    .slice(0, safeLimit)
    .filter((row): row is typeof row & { username: string } => Boolean(row.username));
  return {
    items,
    nextCursor: rows.length > safeLimit ? (items.at(-1)?.username ?? null) : null,
  };
}

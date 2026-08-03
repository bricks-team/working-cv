import { and, eq, gt } from "drizzle-orm";
import {
  accountRecoveryKey,
  encryptedCvDocument,
  publicCv,
  user,
  usernameRedirect,
} from "~/db/schema";
import type { GraphQLContext } from "./context";

export interface CvSource {
  canonicalUsername?: string;
  redirected?: boolean;
  userId: string;
}

export interface PublicCvLookup extends CvSource {
  canonicalUsername: string;
  redirected: boolean;
}

export interface EncryptedDocumentSource {
  algorithm: string;
  ciphertext: string;
  nonce: string;
  schemaVersion: number;
  userId: string;
  version: number;
}

export interface PublicCvSource {
  payload: string;
  userId: string;
  version: number;
}

export interface AccountRecoverySource {
  available: boolean;
  enabled: boolean;
}

export async function loadEncryptedDocument(ctx: GraphQLContext, userId: string) {
  return ctx.db.query.encryptedCvDocument.findFirst({
    where: eq(encryptedCvDocument.userId, userId),
  }) as Promise<EncryptedDocumentSource | null>;
}

export async function loadPublicCv(ctx: GraphQLContext, userId: string) {
  return ctx.db.query.publicCv.findFirst({
    where: eq(publicCv.userId, userId),
  }) as Promise<PublicCvSource | null>;
}

export async function loadAccountRecovery(
  ctx: GraphQLContext,
  userId: string,
): Promise<AccountRecoverySource> {
  const available = Boolean(ctx.accountRecoveryKek);
  const row = await ctx.db.query.accountRecoveryKey.findFirst({
    where: eq(accountRecoveryKey.userId, userId),
    columns: { id: true },
  });
  return { available, enabled: Boolean(row) };
}

export async function loadPublicCvByUsername(
  ctx: GraphQLContext,
  username: string,
): Promise<PublicCvLookup | null> {
  const direct = await ctx.db.query.user.findFirst({
    where: eq(user.username, username),
  });
  if (direct?.username) {
    return { canonicalUsername: direct.username, redirected: false, userId: direct.id };
  }
  const redirect = await ctx.db.query.usernameRedirect.findFirst({
    where: and(
      eq(usernameRedirect.previousUsername, username),
      gt(usernameRedirect.expiresAt, new Date()),
    ),
  });
  if (!redirect) {
    return null;
  }
  const owner = await ctx.db.query.user.findFirst({ where: eq(user.id, redirect.userId) });
  if (!owner?.username) {
    return null;
  }
  return { canonicalUsername: owner.username, redirected: true, userId: owner.id };
}

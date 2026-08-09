import { eq } from "drizzle-orm";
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
  payload: string;
  version: number;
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
    columns: { payload: true, version: true },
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
        publicSnapshot: { payload: result.payload, version: result.version },
        userId: result.userId,
      }
    : null;
}

import { eq } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { accountRecoveryKey, encryptedCvDocument, publicCv, user } from "~/db/schema";
import { unwrapAccountRecoveryKey, wrapAccountRecoveryKey } from "~/crypto/account-recovery";
import { builder } from "./builder";
import type { GraphQLContext } from "./context";
import { EncryptedDocumentInput, PublicCvInput, UsernameInput, validationError } from "./inputs";
import { isValidUsername, normalizeUsername } from "~/validations";
import { CvRef } from "./types";

function requireUserId(ctx: GraphQLContext): string {
  if (!ctx.userId) {
    throw new GraphQLError("Unauthorized", { extensions: { code: "UNAUTHENTICATED" } });
  }
  return ctx.userId;
}

function requireFreshUserId(ctx: GraphQLContext): string {
  const userId = requireUserId(ctx);
  const createdAt = ctx.session?.session.createdAt;
  if (!createdAt || Date.now() - new Date(createdAt).getTime() >= 5 * 60 * 1000) {
    throw new GraphQLError("Recent authentication is required", {
      extensions: { code: "RECENT_AUTH_REQUIRED" },
    });
  }
  return userId;
}

function activeRecoveryKey(ctx: GraphQLContext) {
  if (ctx.accountRecoveryKekNext) {
    return { keyId: "v2", key: ctx.accountRecoveryKekNext };
  }
  if (ctx.accountRecoveryKek) {
    return { keyId: "legacy-v1", key: ctx.accountRecoveryKek };
  }
  return null;
}

function recoveryKeyForEnvelope(ctx: GraphQLContext, keyId: string) {
  if (keyId === "v2") return ctx.accountRecoveryKekNext;
  if (keyId === "legacy-v1") return ctx.accountRecoveryKek;
  return undefined;
}

async function storeAccountRecoveryWrapper(
  ctx: GraphQLContext,
  userId: string,
  documentKey: string,
): Promise<void> {
  const envelope = await createAccountRecoveryWrapper(ctx, userId, documentKey);
  await ctx.db
    .insert(accountRecoveryKey)
    .values({ userId, ...envelope })
    .onConflictDoUpdate({
      target: accountRecoveryKey.userId,
      set: envelope,
    });
}

async function createAccountRecoveryWrapper(
  ctx: GraphQLContext,
  userId: string,
  documentKey: string,
) {
  const recoveryKey = activeRecoveryKey(ctx);
  if (!recoveryKey) {
    throw new GraphQLError("Account recovery is not configured", {
      extensions: { code: "ACCOUNT_RECOVERY_UNAVAILABLE" },
    });
  }
  let envelope;
  try {
    envelope = await wrapAccountRecoveryKey(
      documentKey,
      userId,
      recoveryKey.key,
      recoveryKey.keyId,
    );
  } catch {
    throw validationError("Invalid document key");
  }
  return envelope;
}

const MAX_ENCRYPTED_DOCUMENT_LENGTH = 1_400_000;
const MAX_PUBLIC_SUMMARY_LENGTH = 160;

function assertEncryptedDocumentInput(input: typeof EncryptedDocumentInput.$inferInput): void {
  if (
    input.algorithm !== "AES-256-GCM" ||
    input.schemaVersion !== 1 ||
    input.version !== 1 ||
    input.ciphertext.length === 0 ||
    input.ciphertext.length > MAX_ENCRYPTED_DOCUMENT_LENGTH ||
    input.nonce.length !== 16
  ) {
    throw validationError("Unsupported encrypted document envelope");
  }
}

function assertUsername(value: string): void {
  if (!isValidUsername(value)) {
    throw validationError("Invalid username");
  }
}

function normalizePublicSummary(value: string | null | undefined): string | null {
  const normalized = value?.trim() ?? "";
  if (normalized.length > MAX_PUBLIC_SUMMARY_LENGTH) {
    throw validationError("Public CV summary fields must not exceed 160 characters");
  }
  return normalized || null;
}

const UsernameRef = builder.objectRef<{ username: string }>("Username");
UsernameRef.implement({
  fields: (t) => ({ username: t.exposeString("username", { nullable: false }) }),
});

builder.mutationType({
  fields: (t) => ({
    changeUsername: t.field({
      type: UsernameRef,
      args: { input: t.arg({ type: UsernameInput, required: true }) },
      resolve: async (_root, { input }, ctx) => {
        const userId = requireUserId(ctx);
        const username = normalizeUsername(input.username);
        assertUsername(username);
        try {
          await ctx.db
            .update(user)
            .set({ updatedAt: new Date(), username })
            .where(eq(user.id, userId));
        } catch {
          throw new GraphQLError("Username is unavailable", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        return { username };
      },
    }),
    saveEncryptedDocument: t.field({
      type: CvRef,
      args: {
        documentKey: t.arg.string(),
        input: t.arg({ type: EncryptedDocumentInput, required: true }),
      },
      resolve: async (_root, { documentKey, input }, ctx) => {
        const userId = requireUserId(ctx);
        assertEncryptedDocumentInput(input);
        const documentStatement = ctx.db
          .insert(encryptedCvDocument)
          .values({ userId, ...input })
          .onConflictDoUpdate({
            target: encryptedCvDocument.userId,
            set: input,
          });
        if (documentKey && activeRecoveryKey(ctx)) {
          const envelope = await createAccountRecoveryWrapper(ctx, userId, documentKey);
          const recoveryStatement = ctx.db
            .insert(accountRecoveryKey)
            .values({ userId, ...envelope })
            .onConflictDoUpdate({ target: accountRecoveryKey.userId, set: envelope });
          await ctx.db.batch([documentStatement, recoveryStatement]);
        } else {
          await documentStatement;
        }
        return { userId };
      },
    }),
    enableAccountRecovery: t.field({
      type: CvRef,
      args: { documentKey: t.arg.string({ required: true }) },
      resolve: async (_root, { documentKey }, ctx) => {
        const userId = requireUserId(ctx);
        await storeAccountRecoveryWrapper(ctx, userId, documentKey);
        return { userId };
      },
    }),
    recoverAccountKey: t.field({
      type: "String",
      resolve: async (_root, _args, ctx) => {
        const userId = requireFreshUserId(ctx);
        if (!activeRecoveryKey(ctx)) {
          throw new GraphQLError("Account recovery is not configured", {
            extensions: { code: "ACCOUNT_RECOVERY_UNAVAILABLE" },
          });
        }
        const envelope = await ctx.db.query.accountRecoveryKey.findFirst({
          where: eq(accountRecoveryKey.userId, userId),
        });
        if (!envelope) {
          throw new GraphQLError("Account recovery is not enabled", {
            extensions: { code: "NOT_FOUND" },
          });
        }
        const rateLimit = await ctx.recoveryRateLimit?.limit({ key: userId });
        if (rateLimit && !rateLimit.success) {
          ctx.securityEvents?.writeDataPoint({
            blobs: ["account_recovery", "rate_limited"],
            doubles: [1],
            indexes: [userId],
          });
          throw new GraphQLError("Account recovery rate limit exceeded", {
            extensions: { code: "RATE_LIMITED" },
          });
        }
        const key = recoveryKeyForEnvelope(ctx, envelope.keyId);
        if (!key) {
          throw new GraphQLError("Account recovery is unavailable", {
            extensions: { code: "ACCOUNT_RECOVERY_UNAVAILABLE" },
          });
        }
        try {
          const documentKey = await unwrapAccountRecoveryKey(
            {
              algorithm: envelope.algorithm as "AES-256-GCM",
              ciphertext: envelope.ciphertext,
              keyId: envelope.keyId,
              nonce: envelope.nonce,
              version: envelope.version as 1 | 2,
            },
            userId,
            key,
          );
          if (envelope.keyId === "legacy-v1" && ctx.accountRecoveryKekNext) {
            await storeAccountRecoveryWrapper(ctx, userId, documentKey);
          }
          ctx.securityEvents?.writeDataPoint({
            blobs: ["account_recovery", "succeeded"],
            doubles: [1],
            indexes: [userId],
          });
          return documentKey;
        } catch {
          throw new GraphQLError("Account recovery is unavailable", {
            extensions: { code: "INTERNAL_SERVER_ERROR" },
          });
        }
      },
    }),
    publishCv: t.field({
      type: CvRef,
      args: { input: t.arg({ type: PublicCvInput, required: true }) },
      resolve: async (_root, { input }, ctx) => {
        const userId = requireUserId(ctx);
        if (input.payload.length === 0 || input.payload.length > 1_000_000) {
          throw validationError("Public CV payload must be between 1 and 1000000 characters");
        }
        const summary = {
          displayName: normalizePublicSummary(input.displayName),
          headline: normalizePublicSummary(input.headline),
          location: normalizePublicSummary(input.location),
        };
        await ctx.db
          .insert(publicCv)
          .values({ userId, ...input, ...summary })
          .onConflictDoUpdate({
            target: publicCv.userId,
            set: { ...input, ...summary },
          });
        return { userId };
      },
    }),
    setCvDiscoverability: t.field({
      type: CvRef,
      args: { discoverable: t.arg.boolean({ required: true }) },
      resolve: async (_root, { discoverable }, ctx) => {
        const userId = requireUserId(ctx);
        const result = await ctx.db
          .update(publicCv)
          .set({ discoverable })
          .where(eq(publicCv.userId, userId));
        if (!result.meta.changes) {
          throw new GraphQLError("Publish the CV before enabling discovery", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        return { userId };
      },
    }),
    unpublishCv: t.field({
      type: CvRef,
      resolve: async (_root, _args, ctx) => {
        const userId = requireUserId(ctx);
        await ctx.db.delete(publicCv).where(eq(publicCv.userId, userId));
        return { userId };
      },
    }),
  }),
});

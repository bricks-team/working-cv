import { and, eq, lte } from "drizzle-orm";
import { GraphQLError } from "graphql";
import {
  accountRecoveryKey,
  encryptedCvDocument,
  publicCv,
  user,
  usernameRedirect,
} from "~/db/schema";
import { unwrapAccountRecoveryKey, wrapAccountRecoveryKey } from "~/crypto/account-recovery";
import { builder } from "./builder";
import type { GraphQLContext } from "./context";
import { EncryptedDocumentInput, PublicCvInput, UsernameInput, validationError } from "./inputs";
import { isReservedUsername } from "~/validations";
import { CvRef } from "./types";

function requireUserId(ctx: GraphQLContext): string {
  if (!ctx.userId) {
    throw new GraphQLError("Unauthorized", { extensions: { code: "UNAUTHENTICATED" } });
  }
  return ctx.userId;
}

async function storeAccountRecoveryWrapper(
  ctx: GraphQLContext,
  userId: string,
  documentKey: string,
): Promise<void> {
  if (!ctx.accountRecoveryKek) {
    throw new GraphQLError("Account recovery is not configured", {
      extensions: { code: "ACCOUNT_RECOVERY_UNAVAILABLE" },
    });
  }
  let envelope;
  try {
    envelope = await wrapAccountRecoveryKey(documentKey, userId, ctx.accountRecoveryKek);
  } catch {
    throw validationError("Invalid document key");
  }
  await ctx.db
    .insert(accountRecoveryKey)
    .values({ userId, ...envelope, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: accountRecoveryKey.userId,
      set: { ...envelope, updatedAt: new Date() },
    });
}

function assertEncryptedDocumentInput(input: typeof EncryptedDocumentInput.$inferInput): void {
  if (
    input.algorithm !== "AES-256-GCM" ||
    input.schemaVersion !== 1 ||
    input.version !== 1 ||
    input.ciphertext.length === 0 ||
    input.nonce.length === 0
  ) {
    throw validationError("Unsupported encrypted document envelope");
  }
}

const USERNAME_PATTERN = /^[a-z0-9_-]{3,30}$/;
const USERNAME_RESERVATION_MS = 30 * 24 * 60 * 60 * 1000;

function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

function assertUsername(value: string): void {
  if (!USERNAME_PATTERN.test(value) || isReservedUsername(value)) {
    throw validationError("Invalid username");
  }
}

const UsernameRef = builder.objectRef<{ username: string }>("Username");
UsernameRef.implement({ fields: (t) => ({ username: t.exposeString("username") }) });

builder.mutationType({
  fields: (t) => ({
    changeUsername: t.field({
      type: UsernameRef,
      args: { input: t.arg({ type: UsernameInput, required: true }) },
      resolve: async (_root, { input }, ctx) => {
        const userId = requireUserId(ctx);
        const username = normalizeUsername(input.username);
        assertUsername(username);
        const current = await ctx.db.query.user.findFirst({ where: eq(user.id, userId) });
        if (!current?.username) {
          throw new GraphQLError("Username is not configured", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        if (current.username === username) {
          return { username };
        }
        const now = new Date();
        const expiresAt = new Date(now.getTime() + USERNAME_RESERVATION_MS);
        try {
          await ctx.db.batch([
            ctx.db
              .delete(usernameRedirect)
              .where(
                and(
                  eq(usernameRedirect.previousUsername, username),
                  lte(usernameRedirect.expiresAt, now),
                ),
              ),
            ctx.db.update(user).set({ updatedAt: now, username }).where(eq(user.id, userId)),
            ctx.db
              .delete(usernameRedirect)
              .where(
                and(
                  eq(usernameRedirect.previousUsername, username),
                  eq(usernameRedirect.userId, userId),
                ),
              ),
            ctx.db
              .insert(usernameRedirect)
              .values({ expiresAt, previousUsername: current.username, userId })
              .onConflictDoUpdate({
                target: usernameRedirect.previousUsername,
                set: { expiresAt, userId },
              }),
          ]);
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
        await ctx.db
          .insert(encryptedCvDocument)
          .values({ userId, ...input, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: encryptedCvDocument.userId,
            set: { ...input, updatedAt: new Date() },
          });
        if (documentKey && ctx.accountRecoveryKek) {
          await storeAccountRecoveryWrapper(ctx, userId, documentKey);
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
        const userId = requireUserId(ctx);
        if (!ctx.accountRecoveryKek) {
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
        try {
          return await unwrapAccountRecoveryKey(
            {
              algorithm: envelope.algorithm as "AES-256-GCM",
              ciphertext: envelope.ciphertext,
              nonce: envelope.nonce,
              version: envelope.version as 1,
            },
            userId,
            ctx.accountRecoveryKek,
          );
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
        await ctx.db
          .insert(publicCv)
          .values({ userId, ...input, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: publicCv.userId,
            set: { ...input, updatedAt: new Date() },
          });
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

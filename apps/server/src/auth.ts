import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { and, eq, isNull } from "drizzle-orm";
import { check, maxLength, minLength, optional, pipe, regex, string, transform } from "valibot";
import { ingestRemoteAvatar } from "./avatar-ingest";
import { createGuardedMediaBucket } from "./media-write";
import { isManagedAvatarUrl } from "./avatar-shared";
import { getDb } from "./db";
import { legalAcceptance, user } from "./db/schema";
import { isAccountDeletionRecorded } from "./account-deletion-ledger";
import { parseServerEnv, type ServerBindings } from "./env";
import { parseLegalAcceptance } from "./legal-acceptance";
import { isReservedUsername, normalizeUsername, USERNAME_PATTERN } from "@working-cv/username";

const usernameSchema = optional(
  pipe(
    string(),
    maxLength(64, "Username is too long"),
    transform(normalizeUsername),
    minLength(3, "Username must be at least 3 characters"),
    maxLength(30, "Username must be at most 30 characters"),
    regex(USERNAME_PATTERN, "Username can only contain letters, numbers, hyphens, and underscores"),
    check((value) => !isReservedUsername(value), "This username is reserved"),
  ),
);

const GOOGLE_OAUTH_SCOPES = ["openid", "email", "profile"] as const;
const PRODUCTION_AUTH_ORIGIN = "https://api.working.cv";
const SESSION_COOKIE_DOMAIN = "working.cv";

export function createGoogleOAuthOptions(clientId: string, clientSecret: string) {
  return {
    clientId,
    clientSecret,
    disableDefaultScope: true,
    disableIdTokenSignIn: true,
    scope: [...GOOGLE_OAUTH_SCOPES],
  };
}

export function removeStoredOAuthTokens<T extends Record<string, unknown>>(account: T): T {
  return {
    ...account,
    accessToken: null,
    idToken: null,
    refreshToken: null,
  };
}

export function createSessionStorage(namespace: Pick<KVNamespace, "delete" | "get" | "put">) {
  return {
    delete: (key: string) => namespace.delete(key),
    get: (key: string) => namespace.get(key),
    set: (key: string, value: string, ttl?: number) =>
      namespace.put(key, value, ttl ? { expirationTtl: ttl } : undefined),
  };
}

export function createProductionCookieOptions(authUrl: string) {
  if (new URL(authUrl).origin !== PRODUCTION_AUTH_ORIGIN) {
    return undefined;
  }

  return {
    cookiePrefix: "working-cv",
    crossSubDomainCookies: {
      enabled: true,
      domain: SESSION_COOKIE_DOMAIN,
    },
    useSecureCookies: true,
  };
}

export function createAuthDatabaseHooks(
  bindings: ServerBindings,
  authOrigin: string,
  authSecret: string,
) {
  const bucket = bindings.AVATARS
    ? createGuardedMediaBucket(bindings, (userId) => isActiveUser(bindings, userId))
    : undefined;

  const database = getDb(bindings.DB);
  const updateAvatarUrl = async (userId: string, avatarUrl: string) => {
    await database
      .update(user)
      .set({ image: avatarUrl, updatedAt: new Date() })
      .where(and(eq(user.id, userId), isNull(user.deletionRequestedAt)));
  };
  const getLegalAcceptance = (context: { request?: Request } | null) =>
    context?.request ? parseLegalAcceptance(context.request.headers, authSecret) : null;

  const backfillExternalImage = async (record: {
    id?: string | null;
    image?: string | null;
    userId?: string;
  }) => {
    if (!bucket || typeof bucket.put !== "function") return;
    const userId = record.userId ?? record.id;
    if (!userId) return;

    if (record.image) {
      if (isManagedAvatarUrl(record.image, authOrigin)) return;
      await ingestRemoteAvatar({
        authOrigin,
        bucket,
        imageUrl: record.image,
        updateAvatarUrl,
        userId,
      }).catch(() => undefined);
      return;
    }

    const [existing] = await database
      .select({ id: user.id, image: user.image })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);
    if (!existing?.image || isManagedAvatarUrl(existing.image, authOrigin)) return;
    await ingestRemoteAvatar({
      authOrigin,
      bucket,
      imageUrl: existing.image,
      updateAvatarUrl,
      userId: existing.id,
    }).catch(() => undefined);
  };

  return {
    account: {
      create: {
        before: async (account: Record<string, unknown>) => ({
          data: removeStoredOAuthTokens(account),
        }),
      },
      update: {
        before: async (account: Record<string, unknown>) => ({
          data: removeStoredOAuthTokens(account),
        }),
      },
    },
    session: {
      create: {
        before: async (created: { userId: string }, context: { request?: Request } | null) =>
          Boolean(await getLegalAcceptance(context)) &&
          (await isActiveUser(bindings, created.userId)),
        after: async (session: { userId: string }, context: { request?: Request } | null) => {
          const acceptance = await getLegalAcceptance(context);
          if (acceptance) {
            await database
              .insert(legalAcceptance)
              .values({
                acceptedAt: acceptance.acceptedAt,
                age14Confirmed: acceptance.age14Confirmed,
                id: crypto.randomUUID(),
                locale: acceptance.locale,
                privacyVersion: acceptance.privacyVersion,
                termsVersion: acceptance.termsVersion,
                userId: session.userId,
              })
              .onConflictDoNothing();
          }
          await backfillExternalImage(session);
        },
      },
    },
    user: {
      create: {
        before: async (
          created: { id: string; image?: string | null },
          context: { request?: Request } | null,
        ) => {
          if (!(await getLegalAcceptance(context))) return false;
          return { data: created };
        },
        after: async (created: { id: string; image?: string | null }) => {
          await backfillExternalImage(created);
        },
      },
      update: {
        after: async (updated: { id: string; image?: string | null }) => {
          await backfillExternalImage(updated);
        },
      },
    },
  };
}

async function createAuth(bindings: ServerBindings) {
  const env = parseServerEnv(bindings);
  const db = getDb(bindings.DB);
  const authOrigin = new URL(env.BETTER_AUTH_URL).origin;
  const sessionStorage =
    bindings.AUTH_SESSIONS && bindings.DEV_AUTH_ENABLED !== "true"
      ? createSessionStorage(bindings.AUTH_SESSIONS)
      : undefined;
  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "sqlite" }),
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: env.WEB_ORIGINS.split(",").map((origin) => origin.trim()),
    advanced: createProductionCookieOptions(env.BETTER_AUTH_URL),
    databaseHooks: createAuthDatabaseHooks(bindings, authOrigin, env.BETTER_AUTH_SECRET),
    secondaryStorage: sessionStorage,
    session: {
      freshAge: 5 * 60,
      storeSessionInDatabase: false,
    },
    verification: { storeInDatabase: false, storeIdentifier: "hashed" },
    socialProviders: {
      ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              ...createGoogleOAuthOptions(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET),
            },
          }
        : {}),
      ...(env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET
        ? {
            discord: {
              clientId: env.DISCORD_CLIENT_ID,
              clientSecret: env.DISCORD_CLIENT_SECRET,
            },
          }
        : {}),
      ...(env.TWITTER_CLIENT_ID && env.TWITTER_CLIENT_SECRET
        ? {
            twitter: {
              clientId: env.TWITTER_CLIENT_ID,
              clientSecret: env.TWITTER_CLIENT_SECRET,
            },
          }
        : {}),
      ...(env.LINKEDIN_CLIENT_ID && env.LINKEDIN_CLIENT_SECRET
        ? {
            linkedin: {
              clientId: env.LINKEDIN_CLIENT_ID,
              clientSecret: env.LINKEDIN_CLIENT_SECRET,
            },
          }
        : {}),
    },
    account: {
      encryptOAuthTokens: true,
      accountLinking: {
        enabled: true,
        allowDifferentEmails: false,
        allowUnlinkingAll: false,
        disableImplicitLinking: true,
        trustedProviders: ["google", "discord", "twitter", "linkedin"],
      },
    },
    user: {
      additionalFields: {
        username: {
          type: "string",
          unique: true,
          required: false,
          input: true,
          validator: { input: usernameSchema },
        },
        preferredLocale: {
          type: "string",
          required: true,
          defaultValue: "auto",
          input: false,
        },
      },
    },
  });
}

const authByDatabase = new WeakMap<D1Database, Promise<Auth>>();

export function getAuth(bindings: ServerBindings): Promise<Auth> {
  if (!bindings.DB) {
    return createAuth(bindings);
  }
  const cached = authByDatabase.get(bindings.DB);
  if (cached) {
    return cached;
  }
  const pending = createAuth(bindings).catch((error) => {
    if (bindings.DB) {
      authByDatabase.delete(bindings.DB);
    }
    throw error;
  });
  authByDatabase.set(bindings.DB, pending);
  return pending;
}

export async function revokeUserSessions(bindings: ServerBindings, userId: string): Promise<void> {
  const context = await (await getAuth(bindings)).$context;
  await context.internalAdapter.deleteUserSessions(userId);
}

export async function isActiveUser(bindings: ServerBindings, userId: string): Promise<boolean> {
  const [owner] = await getDb(bindings.DB)
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.id, userId), isNull(user.deletionRequestedAt)))
    .limit(1);
  return Boolean(owner) && !(await isAccountDeletionRecorded(bindings, userId));
}

export async function getActiveSession(bindings: ServerBindings, headers: Headers) {
  const session = await (await getAuth(bindings)).api.getSession({ headers });
  return session && (await isActiveUser(bindings, session.user.id)) ? session : null;
}

export type Auth = Awaited<ReturnType<typeof createAuth>>;

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { eq } from "drizzle-orm";
import { check, maxLength, minLength, optional, pipe, regex, string, transform } from "valibot";
import { ingestRemoteAvatar } from "./avatar-ingest";
import { isManagedAvatarUrl } from "./avatar-shared";
import { getDb } from "./db";
import { user } from "./db/schema";
import { parseServerEnv, type ServerBindings } from "./env";
import { isReservedUsername, normalizeUsername, USERNAME_PATTERN } from "./validations";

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
    scope: [...GOOGLE_OAUTH_SCOPES],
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

function createAvatarIngestHooks(bindings: ServerBindings, authOrigin: string) {
  const bucket = bindings.AVATARS;
  if (!bucket || typeof bucket.put !== "function") return undefined;

  const database = getDb(bindings.DB);
  const updateAvatarUrl = async (userId: string, avatarUrl: string) => {
    await database
      .update(user)
      .set({ image: avatarUrl, updatedAt: new Date() })
      .where(eq(user.id, userId));
  };

  const replaceExternalImage = async (record: {
    id?: string | null;
    image?: string | null;
  }): Promise<{ data: { image: string } } | void> => {
    if (!record.id || !record.image || isManagedAvatarUrl(record.image, authOrigin)) return;
    const managedUrl = await ingestRemoteAvatar({
      authOrigin,
      bucket,
      imageUrl: record.image,
      userId: record.id,
    }).catch(() => null);
    if (!managedUrl) return;
    return { data: { image: managedUrl } };
  };

  const backfillExternalImage = async (record: {
    id?: string | null;
    image?: string | null;
    userId?: string;
  }) => {
    const userId = record.id ?? record.userId;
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
    session: {
      create: {
        after: async (session: { userId: string }) => {
          await backfillExternalImage(session);
        },
      },
    },
    user: {
      create: {
        before: async (created: { id: string; image?: string | null }) =>
          replaceExternalImage(created),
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
  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "sqlite" }),
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: env.WEB_ORIGINS.split(",").map((origin) => origin.trim()),
    advanced: createProductionCookieOptions(env.BETTER_AUTH_URL),
    databaseHooks: createAvatarIngestHooks(bindings, authOrigin),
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
      accountLinking: {
        enabled: true,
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

export type Auth = Awaited<ReturnType<typeof createAuth>>;

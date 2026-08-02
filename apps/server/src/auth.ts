import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { check, maxLength, minLength, optional, pipe, regex, string, transform } from "valibot";
import { createAppleClientSecret } from "./auth-apple-secret";
import { getDb } from "./db";
import { parseServerEnv, type ServerBindings } from "./env";
import { isReservedUsername } from "./validations";

const usernameSchema = optional(
  pipe(
    string(),
    minLength(3, "Username must be at least 3 characters"),
    maxLength(30, "Username must be at most 30 characters"),
    regex(
      /^[a-z0-9_-]+$/,
      "Username can only contain lowercase letters, numbers, hyphens, and underscores",
    ),
    check((value) => !isReservedUsername(value), "This username is reserved"),
    transform((value) => value.trim().toLowerCase()),
  ),
);

export const GOOGLE_OAUTH_SCOPES = ["openid", "email", "profile"] as const;

export function createGoogleOAuthOptions(clientId: string, clientSecret: string) {
  return {
    clientId,
    clientSecret,
    disableDefaultScope: true,
    scope: [...GOOGLE_OAUTH_SCOPES],
  };
}

async function createAuth(bindings: ServerBindings) {
  const env = parseServerEnv(bindings);
  const db = getDb(bindings.DB);
  const appleClientSecret =
    env.APPLE_CLIENT_ID && env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY
      ? await createAppleClientSecret({
          teamId: env.APPLE_TEAM_ID,
          clientId: env.APPLE_CLIENT_ID,
          keyId: env.APPLE_KEY_ID,
          privateKey: env.APPLE_PRIVATE_KEY,
        })
      : undefined;

  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "sqlite" }),
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: env.WEB_ORIGINS.split(",").map((origin) => origin.trim()),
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
      ...(appleClientSecret && env.APPLE_CLIENT_ID
        ? {
            apple: {
              clientId: env.APPLE_CLIENT_ID,
              clientSecret: appleClientSecret,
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
        trustedProviders: ["google", "apple", "discord", "twitter", "linkedin"],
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

import {
  check,
  maxLength,
  minLength,
  object,
  optional,
  pipe,
  regex,
  safeParse,
  string,
  url,
} from "valibot";

const HTTP_URL_PATTERN = /^https?:\/\//;
const PLACEHOLDER_PATTERN = /^(your-|change-me|placeholder)/i;

const httpUrl = pipe(
  string(),
  url(),
  check((value) => HTTP_URL_PATTERN.test(value)),
);

const optionalCredential = optional(pipe(string(), maxLength(16_384)));
const optionalRecoveryKek = optional(pipe(string(), regex(/^[A-Za-z0-9+/]{43}=$/), maxLength(44)));

const serverEnvSchema = object({
  BETTER_AUTH_SECRET: pipe(
    string(),
    minLength(32),
    check((value) => !PLACEHOLDER_PATTERN.test(value)),
  ),
  BETTER_AUTH_URL: httpUrl,
  WEB_ORIGINS: pipe(string(), minLength(1)),
  GOOGLE_CLIENT_ID: optionalCredential,
  GOOGLE_CLIENT_SECRET: optionalCredential,
  DISCORD_CLIENT_ID: optionalCredential,
  DISCORD_CLIENT_SECRET: optionalCredential,
  TWITTER_CLIENT_ID: optionalCredential,
  TWITTER_CLIENT_SECRET: optionalCredential,
  LINKEDIN_CLIENT_ID: optionalCredential,
  LINKEDIN_CLIENT_SECRET: optionalCredential,
  ACCOUNT_RECOVERY_KEK: optionalRecoveryKek,
  ACCOUNT_RECOVERY_KEK_NEXT: optionalRecoveryKek,
});

export interface ServerEnv {
  ACCOUNT_RECOVERY_KEK?: string;
  ACCOUNT_RECOVERY_KEK_NEXT?: string;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  DISCORD_CLIENT_ID?: string;
  DISCORD_CLIENT_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  LINKEDIN_CLIENT_ID?: string;
  LINKEDIN_CLIENT_SECRET?: string;
  TWITTER_CLIENT_ID?: string;
  TWITTER_CLIENT_SECRET?: string;
  WEB_ORIGINS: string;
}

export interface ServerBindings {
  AUTH_SESSIONS?: KVNamespace;
  EVENTS?: AnalyticsEngineDataset;
  AVATARS?: R2Bucket;
  DB?: D1Database;
  DEV_AUTH_ENABLED?: string;
  RECOVERY_RATE_LIMIT?: RateLimit;
  [key: string]: unknown;
}

const CREDENTIAL_GROUPS = [
  ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
  ["DISCORD_CLIENT_ID", "DISCORD_CLIENT_SECRET"],
  ["TWITTER_CLIENT_ID", "TWITTER_CLIENT_SECRET"],
  ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET"],
] as const;

function invalidFields(fields: Iterable<string>): Error {
  return new Error(`Invalid environment variables: ${[...fields].join(", ")}`);
}

export function parseServerEnv(input: Record<string, unknown>): ServerEnv {
  const normalized = Object.fromEntries(
    Object.entries(input).map(([key, value]) => [key, value === "" ? undefined : value]),
  );
  const result = safeParse(serverEnvSchema, normalized);
  if (!result.success) {
    throw invalidFields(
      result.issues.map((issue) => {
        const key = issue.path?.[0]?.key;
        return typeof key === "string" ? key : "environment";
      }),
    );
  }

  const values = result.output;
  for (const group of CREDENTIAL_GROUPS) {
    if (group.some((key) => values[key] !== undefined)) {
      const missing = group.filter((key) => values[key] === undefined);
      if (missing.length > 0) {
        throw invalidFields(missing);
      }
    }
  }
  return values;
}

export function requireDbBinding(binding: D1Database | undefined): D1Database {
  if (!binding || typeof binding.prepare !== "function") {
    throw invalidFields(["DB"]);
  }
  return binding;
}

export function requireAvatarBucket(binding: R2Bucket | undefined): R2Bucket {
  if (!binding || typeof binding.get !== "function" || typeof binding.put !== "function") {
    throw invalidFields(["AVATARS"]);
  }
  return binding;
}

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
import { parseCvDocumentKeyring, type CvDocumentKeyringInput } from "./cv-document-crypto";

const HTTP_URL_PATTERN = /^https?:\/\//;
const PLACEHOLDER_PATTERN = /^(your-|change-me|placeholder)/i;

const httpUrl = pipe(
  string(),
  url(),
  check((value) => HTTP_URL_PATTERN.test(value)),
);

const optionalCredential = optional(pipe(string(), maxLength(16_384)));

const serverEnvSchema = object({
  BETTER_AUTH_SECRET: pipe(
    string(),
    minLength(32),
    check((value) => !PLACEHOLDER_PATTERN.test(value)),
  ),
  BETTER_AUTH_URL: httpUrl,
  CV_DOCUMENT_ACTIVE_KEY_ID: pipe(string(), regex(/^v[1-8]$/)),
  CV_DOCUMENT_KEY_V1: optional(pipe(string(), regex(/^[A-Za-z0-9_-]{43}$/))),
  CV_DOCUMENT_KEY_V2: optional(pipe(string(), regex(/^[A-Za-z0-9_-]{43}$/))),
  CV_DOCUMENT_KEY_V3: optional(pipe(string(), regex(/^[A-Za-z0-9_-]{43}$/))),
  CV_DOCUMENT_KEY_V4: optional(pipe(string(), regex(/^[A-Za-z0-9_-]{43}$/))),
  CV_DOCUMENT_KEY_V5: optional(pipe(string(), regex(/^[A-Za-z0-9_-]{43}$/))),
  CV_DOCUMENT_KEY_V6: optional(pipe(string(), regex(/^[A-Za-z0-9_-]{43}$/))),
  CV_DOCUMENT_KEY_V7: optional(pipe(string(), regex(/^[A-Za-z0-9_-]{43}$/))),
  CV_DOCUMENT_KEY_V8: optional(pipe(string(), regex(/^[A-Za-z0-9_-]{43}$/))),
  WEB_ORIGINS: pipe(string(), minLength(1)),
  GOOGLE_CLIENT_ID: optionalCredential,
  GOOGLE_CLIENT_SECRET: optionalCredential,
  DISCORD_CLIENT_ID: optionalCredential,
  DISCORD_CLIENT_SECRET: optionalCredential,
  TWITTER_CLIENT_ID: optionalCredential,
  TWITTER_CLIENT_SECRET: optionalCredential,
  LINKEDIN_CLIENT_ID: optionalCredential,
  LINKEDIN_CLIENT_SECRET: optionalCredential,
});

interface ServerEnv {
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  CV_DOCUMENT_ACTIVE_KEY_ID: string;
  CV_DOCUMENT_KEY_V1?: string;
  CV_DOCUMENT_KEY_V2?: string;
  CV_DOCUMENT_KEY_V3?: string;
  CV_DOCUMENT_KEY_V4?: string;
  CV_DOCUMENT_KEY_V5?: string;
  CV_DOCUMENT_KEY_V6?: string;
  CV_DOCUMENT_KEY_V7?: string;
  CV_DOCUMENT_KEY_V8?: string;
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
  API_RATE_LIMITER?: RateLimit;
  TELEMETRY_RATE_LIMITER?: RateLimit;
  AUTH_RATE_LIMITER?: RateLimit;
  AUTH_SESSIONS?: KVNamespace;
  OAUTH_KV?: KVNamespace;
  OAUTH_PROVIDER?: import("@cloudflare/workers-oauth-provider").OAuthHelpers;
  EVENTS?: AnalyticsEngineDataset;
  AVATARS?: R2Bucket;
  DB?: D1Database;
  CV_DOCUMENT_ACTIVE_KEY_ID?: string;
  CV_DOCUMENT_KEY_V1?: string;
  CV_DOCUMENT_KEY_V2?: string;
  CV_DOCUMENT_KEY_V3?: string;
  CV_DOCUMENT_KEY_V4?: string;
  CV_DOCUMENT_KEY_V5?: string;
  CV_DOCUMENT_KEY_V6?: string;
  CV_DOCUMENT_KEY_V7?: string;
  CV_DOCUMENT_KEY_V8?: string;
  DEV_AUTH_ENABLED?: string;
  [key: string]: unknown;
}

export function cvDocumentKeyringFromEnv(
  env: Pick<
    ServerEnv,
    | "CV_DOCUMENT_ACTIVE_KEY_ID"
    | "CV_DOCUMENT_KEY_V1"
    | "CV_DOCUMENT_KEY_V2"
    | "CV_DOCUMENT_KEY_V3"
    | "CV_DOCUMENT_KEY_V4"
    | "CV_DOCUMENT_KEY_V5"
    | "CV_DOCUMENT_KEY_V6"
    | "CV_DOCUMENT_KEY_V7"
    | "CV_DOCUMENT_KEY_V8"
  >,
): CvDocumentKeyringInput {
  return {
    activeKeyId: env.CV_DOCUMENT_ACTIVE_KEY_ID,
    keys: {
      v1: env.CV_DOCUMENT_KEY_V1,
      v2: env.CV_DOCUMENT_KEY_V2,
      v3: env.CV_DOCUMENT_KEY_V3,
      v4: env.CV_DOCUMENT_KEY_V4,
      v5: env.CV_DOCUMENT_KEY_V5,
      v6: env.CV_DOCUMENT_KEY_V6,
      v7: env.CV_DOCUMENT_KEY_V7,
      v8: env.CV_DOCUMENT_KEY_V8,
    },
  };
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
  try {
    parseCvDocumentKeyring(cvDocumentKeyringFromEnv(values));
  } catch {
    throw invalidFields([
      "CV_DOCUMENT_ACTIVE_KEY_ID",
      `CV_DOCUMENT_KEY_${values.CV_DOCUMENT_ACTIVE_KEY_ID.toUpperCase()}`,
    ]);
  }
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

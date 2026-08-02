import { check, object, optional, pipe, safeParse, string, url } from "valibot";

const LOCAL_SERVER_URL = "http://localhost:8787";
const HTTP_URL_PATTERN = /^https?:\/\//;
const PLACEHOLDER_PATTERN = /^(your-|change-me|placeholder)/i;

const webEnvSchema = object({
  SERVER_URL: optional(
    pipe(
      string(),
      url(),
      check((value) => HTTP_URL_PATTERN.test(value)),
      check((value) => !PLACEHOLDER_PATTERN.test(value)),
    ),
    LOCAL_SERVER_URL,
  ),
});

export interface WebEnv {
  SERVER_URL: string;
}

export function parseWebEnv(input: Record<string, unknown>): WebEnv {
  const result = safeParse(webEnvSchema, {
    ...input,
    SERVER_URL: input.SERVER_URL === "" ? undefined : input.SERVER_URL,
  });
  if (!result.success) {
    const fields = new Set(
      result.issues.map((issue) => {
        const key = issue.path?.[0]?.key;
        return typeof key === "string" ? key : "environment";
      }),
    );
    throw new Error(`Invalid environment variables: ${[...fields].join(", ")}`);
  }
  return result.output;
}

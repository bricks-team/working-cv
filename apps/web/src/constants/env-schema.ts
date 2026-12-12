import { check, object, pipe, safeParse, string, url, type InferOutput } from "valibot";

const HTTP_URL_PATTERN = /^https?:\/\//;

const webEnvSchema = object({
  VITE_SERVER_URL: pipe(
    string(),
    url(),
    check((value) => HTTP_URL_PATTERN.test(value)),
  ),
});

export function parseWebEnv(input: Record<string, unknown>): InferOutput<typeof webEnvSchema> {
  for (const key of Object.keys(input)) {
    if (key.startsWith("VITE_") && !Object.hasOwn(webEnvSchema.entries, key)) {
      throw new Error("Unexpected public environment variable: " + key);
    }
  }
  const result = safeParse(webEnvSchema, input);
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

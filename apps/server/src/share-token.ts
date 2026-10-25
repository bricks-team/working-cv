const SHARE_TOKEN_BYTES = 16;
const SHARE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{22}$/;

/** Unlisted CV access depends on an unguessable token. Use 128 random bits independent of the username. */
export function createShareToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(SHARE_TOKEN_BYTES));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

export function isShareToken(value: unknown): value is string {
  return typeof value === "string" && SHARE_TOKEN_PATTERN.test(value);
}

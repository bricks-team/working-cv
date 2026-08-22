const SHARE_TOKEN_BYTES = 16;
const SHARE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{22}$/;

/**
 * A share link is the only credential guarding an unlisted CV, so the token
 * carries 128 bits of entropy and is never derived from the username.
 */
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

export { SHARE_TOKEN_PATTERN };

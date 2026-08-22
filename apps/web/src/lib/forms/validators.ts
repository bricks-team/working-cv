import { isReservedUsername, USERNAME_PATTERN } from "@working-cv/username";

export type UsernameErrorKey = "required" | "minLength" | "invalidChars" | "reserved";

export function getUsernameError(value: string): UsernameErrorKey | undefined {
  const username = value.trim().toLowerCase();
  if (!username) return "required";
  if (username.length < 3) return "minLength";
  if (!USERNAME_PATTERN.test(username)) return "invalidChars";
  if (isReservedUsername(username)) return "reserved";
  return undefined;
}

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

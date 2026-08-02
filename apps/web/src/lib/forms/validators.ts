import { isReservedUsername, USERNAME_REGEX } from "~/lib/validations";

export type UsernameErrorKey = "required" | "minLength" | "invalidChars" | "reserved";

export function getUsernameError(value: string): UsernameErrorKey | undefined {
  const username = value.trim().toLowerCase();
  if (!username) return "required";
  if (username.length < 3) return "minLength";
  if (!USERNAME_REGEX.test(username)) return "invalidChars";
  if (isReservedUsername(username)) return "reserved";
  return undefined;
}

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

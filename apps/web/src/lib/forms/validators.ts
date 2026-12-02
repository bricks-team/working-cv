import { isReservedUsername, normalizeUsername, USERNAME_PATTERN } from "@working-cv/username";

type UsernameErrorKey = "required" | "minLength" | "invalidChars" | "reserved";

export function getUsernameError(value: string): UsernameErrorKey | undefined {
  const username = normalizeUsername(value);
  if (!username) return "required";
  if (username.length < 3) return "minLength";
  if (!USERNAME_PATTERN.test(username)) return "invalidChars";
  if (isReservedUsername(username)) return "reserved";
  return undefined;
}

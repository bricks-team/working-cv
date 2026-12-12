import { isReservedUsername, normalizeUsername, USERNAME_PATTERN } from "@working-cv/username";
import { match } from "ts-pattern";
import { m } from "~/paraglide/messages";

type UsernameErrorKey = "required" | "minLength" | "invalidChars" | "reserved";

export function getUsernameError(value: string): UsernameErrorKey | undefined {
  const username = normalizeUsername(value);
  if (!username) return "required";
  if (username.length < 3) return "minLength";
  if (!USERNAME_PATTERN.test(username)) return "invalidChars";
  if (isReservedUsername(username)) return "reserved";
  return undefined;
}

export function getUsernameErrorMessage(value: string) {
  return match(getUsernameError(value))
    .with("invalidChars", () => m.username_errors_invalid_chars())
    .with("minLength", () => m.username_errors_min_length())
    .with("required", () => m.username_errors_required())
    .with("reserved", () => m.username_errors_reserved())
    .with(undefined, () => undefined)
    .exhaustive();
}

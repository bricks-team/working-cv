import { baseLocale, cookieMaxAge, cookieName, isLocale, type Locale } from "~/paraglide/runtime";
import { resolveBrowserLocale } from "./locale-strategy";

const automaticLanguagePreference = "auto" as const;
const languagePreferenceCookieName = "WORKING_CV_LANGUAGE_PREFERENCE";
export type LanguagePreference = Locale | typeof automaticLanguagePreference;

export function isLanguagePreference(value: string): value is LanguagePreference {
  return value === automaticLanguagePreference || isLocale(value);
}

export function readLanguagePreferenceCookie(cookie = document.cookie): Locale | null {
  const prefix = `${cookieName}=`;
  const value = cookie
    .split(";")
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith(prefix))
    ?.slice(prefix.length);
  return value && isLocale(value) ? value : null;
}

export function readAppliedLanguagePreference(cookie = document.cookie): LanguagePreference | null {
  const prefix = `${languagePreferenceCookieName}=`;
  const value = cookie
    .split(";")
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith(prefix))
    ?.slice(prefix.length);
  return value && isLanguagePreference(value) ? value : null;
}

export function applyLanguagePreference(
  preference: LanguagePreference,
  reload = () => window.location.reload(),
): boolean {
  const current = readLanguagePreferenceCookie();
  const appliedPreference = readAppliedLanguagePreference();
  const next = preference === automaticLanguagePreference ? null : preference;
  const browserLocale = resolveBrowserLocale(navigator.languages) ?? baseLocale;
  const automaticLocaleIsCurrent = current === null || current === browserLocale;
  if (
    preference === automaticLanguagePreference &&
    appliedPreference === null &&
    automaticLocaleIsCurrent
  ) {
    document.cookie = `${languagePreferenceCookieName}=${preference}; path=/; max-age=${cookieMaxAge}; samesite=lax`;
    return false;
  }
  const alreadyApplied =
    preference === automaticLanguagePreference
      ? appliedPreference === preference && automaticLocaleIsCurrent
      : appliedPreference === preference && current === next;
  if (alreadyApplied) return false;

  document.cookie = `${languagePreferenceCookieName}=${preference}; path=/; max-age=${cookieMaxAge}; samesite=lax`;
  document.cookie =
    next === null
      ? `${cookieName}=; path=/; max-age=0; samesite=lax`
      : `${cookieName}=${next}; path=/; max-age=${cookieMaxAge}; samesite=lax`;
  reload();
  return true;
}

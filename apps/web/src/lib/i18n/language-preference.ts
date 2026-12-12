import { cookieMaxAge, cookieName, isLocale, type Locale } from "~/paraglide/runtime";

const automaticLanguagePreference = "auto" as const;
const languagePreferenceCookieName = "WORKING_CV_LANGUAGE_PREFERENCE";
export type LanguagePreference = Locale | typeof automaticLanguagePreference;

export function isLanguagePreference(value: string): value is LanguagePreference {
  return value === automaticLanguagePreference || isLocale(value);
}

function readCookie(cookie: string, name: string) {
  const prefix = `${name}=`;
  return cookie
    .split(";")
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith(prefix))
    ?.slice(prefix.length);
}

function browserCookies() {
  try {
    return document.cookie;
  } catch {
    return null;
  }
}

export function readAppliedLanguagePreference(
  cookie = browserCookies(),
): LanguagePreference | null {
  const value = cookie && readCookie(cookie, languagePreferenceCookieName);
  return value && isLanguagePreference(value) ? value : null;
}

export function applyLanguagePreference(preference: LanguagePreference) {
  const cookie = browserCookies();
  if (cookie === null) return;
  if (readAppliedLanguagePreference(cookie) !== preference) {
    document.cookie = `${languagePreferenceCookieName}=${preference}; path=/; max-age=${cookieMaxAge}; samesite=lax`;
  }
  const current = readCookie(cookie, cookieName);
  if (preference === automaticLanguagePreference) {
    if (current) document.cookie = `${cookieName}=; path=/; max-age=0; samesite=lax`;
  } else if (current !== preference) {
    document.cookie = `${cookieName}=${preference}; path=/; max-age=${cookieMaxAge}; samesite=lax`;
  }
}

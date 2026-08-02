import { COOKIE_NAME, defaultLocale, locales, type Locale } from "~/i18n/routing";

function readCookie(cookie: string | undefined): string | undefined {
  const value = cookie
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`))
    ?.slice(COOKIE_NAME.length + 1);
  return value || undefined;
}

export function getInitialLocale(input: { cookie?: string; language?: string }): Locale {
  const cookieLocale = readCookie(input.cookie);
  if (cookieLocale && locales.includes(cookieLocale as Locale)) {
    return cookieLocale as Locale;
  }

  const language = input.language?.toLowerCase().split("-")[0];
  return language && locales.includes(language as Locale) ? (language as Locale) : defaultLocale;
}

export function persistLocale(locale: Locale): void {
  document.cookie = `${COOKIE_NAME}=${locale}; Path=/; Max-Age=${365 * 24 * 60 * 60}; SameSite=Lax`;
}

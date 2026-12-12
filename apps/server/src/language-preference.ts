const languagePreferences = ["auto", "en", "ko", "ja", "zh-Hans", "zh-Hant"] as const;

export type LanguagePreference = (typeof languagePreferences)[number];
export type Locale = Exclude<LanguagePreference, "auto">;

export function isLanguagePreference(value: string): value is LanguagePreference {
  return languagePreferences.includes(value as LanguagePreference);
}

export function resolveRequestLocale(headers: Headers, preferredLocale?: string): Locale {
  if (preferredLocale && isLanguagePreference(preferredLocale)) {
    if (preferredLocale !== "auto") return preferredLocale;
  } else {
    const cookies = headers
      .get("cookie")
      ?.split(";")
      .map((cookie) => cookie.trim());
    for (const prefix of ["PARAGLIDE_LOCALE=", "WORKING_CV_LANGUAGE_PREFERENCE="]) {
      const value = cookies?.find((cookie) => cookie.startsWith(prefix))?.slice(prefix.length);
      if (value && isLanguagePreference(value) && value !== "auto") return value;
    }
  }

  let locale: Locale = "en";
  let bestQuality = 0;
  for (const entry of headers.get("accept-language")?.split(",") ?? []) {
    const [tag = "", weight = "q=1"] = entry.toLowerCase().trim().split(";");
    const quality = Number(weight.trim().replace(/^q=/, ""));
    if (!(quality > bestQuality && quality <= 1)) continue;
    const [language] = tag.trim().split("-");
    if (language === "zh") {
      locale = /^zh-(?:.*-)?(?:hant|tw|hk|mo)(?:-|$)/.test(tag.trim()) ? "zh-Hant" : "zh-Hans";
    } else if (language === "en" || language === "ko" || language === "ja") {
      locale = language;
    } else continue;
    bestQuality = quality;
  }
  return locale;
}

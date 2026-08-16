export const languagePreferences = ["auto", "en", "ko", "ja", "zh-Hans", "zh-Hant"] as const;

export type LanguagePreference = (typeof languagePreferences)[number];

export function isLanguagePreference(value: string): value is LanguagePreference {
  return languagePreferences.includes(value as LanguagePreference);
}

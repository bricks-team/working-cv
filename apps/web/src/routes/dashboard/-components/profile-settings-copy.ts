import type { LanguagePreference } from "~/lib/i18n/language-preference";
import { m } from "~/paraglide/messages";

export const cvVisibilities = ["private", "unlisted", "public"] as const;
export type CvVisibility = (typeof cvVisibilities)[number];

export const languageOptions = [
  ["auto", null],
  ["ko", "한국어"],
  ["en", "English"],
  ["ja", "日本語"],
  ["zh-Hans", "简体中文"],
  ["zh-Hant", "繁體中文"],
] as const satisfies ReadonlyArray<readonly [LanguagePreference, string | null]>;

export function isCvVisibility(value: string): value is CvVisibility {
  return (cvVisibilities as readonly string[]).includes(value);
}

export function visibilityLabel(visibility: CvVisibility): string {
  if (visibility === "public") return m.profile_form_visibility_public();
  if (visibility === "unlisted") return m.profile_form_visibility_unlisted();
  return m.profile_form_visibility_private();
}

export function visibilityDescription(visibility: CvVisibility): string {
  if (visibility === "public") return m.profile_form_visibility_public_description();
  if (visibility === "unlisted") return m.profile_form_visibility_unlisted_description();
  return m.profile_form_visibility_private_description();
}

export function languageLabel(preference: LanguagePreference): string {
  return (
    languageOptions.find(([value]) => value === preference)?.[1] ?? m.profile_form_language_auto()
  );
}

export function publicUrlDescription(username: string, visibility: CvVisibility): string {
  return visibility === "public"
    ? m.profile_form_public_url({ username })
    : m.profile_form_public_url_unpublished({ username });
}

export function exploreVisibilityDescription(visibility: CvVisibility): string {
  return visibility === "public"
    ? m.profile_form_explore_visibility_description()
    : m.profile_form_explore_visibility_disabled_description();
}

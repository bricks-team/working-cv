import {
  baseLocale,
  defineCustomClientStrategy,
  defineCustomServerStrategy,
  toLocale,
  type Locale,
} from "~/paraglide/runtime";
import { readAppliedLanguagePreference } from "./language-preference";

const strategyName = "custom-browser-language";

function resolveLocale(languageTags: readonly string[], cookie?: string): Locale {
  const preference = readAppliedLanguagePreference(cookie);
  if (preference && preference !== "auto") return preference;
  for (const languageTag of languageTags) {
    const normalizedTag = languageTag.trim().toLowerCase();
    if (normalizedTag === "zh" || normalizedTag.startsWith("zh-")) {
      if (/^zh-(?:.*-)?(?:hant|tw|hk|mo)(?:-|$)/.test(normalizedTag)) return "zh-Hant";
      return "zh-Hans";
    }
    const matchedLocale = toLocale(normalizedTag) ?? toLocale(normalizedTag.split("-")[0]);
    if (matchedLocale) return matchedLocale;
  }
  return baseLocale;
}

defineCustomServerStrategy(strategyName, {
  getLocale: (request) =>
    resolveLocale(
      (request?.headers.get("accept-language") ?? "")
        .split(",")
        .map((entry) => {
          const [languageTag = "", quality = "q=1"] = entry.trim().split(";");
          return { languageTag, quality: Number(quality.trim().replace(/^q=/i, "")) };
        })
        .filter(({ quality }) => quality > 0 && quality <= 1)
        .toSorted((left, right) => right.quality - left.quality)
        .map(({ languageTag }) => languageTag),
      request?.headers.get("cookie") ?? "",
    ),
});

defineCustomClientStrategy(strategyName, {
  getLocale: () =>
    typeof document === "undefined" ? undefined : resolveLocale(navigator.languages),
  setLocale: () => undefined,
});

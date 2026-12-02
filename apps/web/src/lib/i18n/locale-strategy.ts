import {
  cookieName,
  defineCustomClientStrategy,
  defineCustomServerStrategy,
  toLocale,
  type Locale,
} from "~/paraglide/runtime";

const strategyName = "custom-browser-language";

export function resolveBrowserLocale(languageTags: readonly string[]): Locale | undefined {
  for (const languageTag of languageTags) {
    const normalizedTag = languageTag.trim().toLowerCase();
    if (normalizedTag === "zh" || normalizedTag.startsWith("zh-")) {
      if (/^zh-(?:.*-)?(?:hant|tw|hk|mo)(?:-|$)/.test(normalizedTag)) return "zh-Hant";
      return "zh-Hans";
    }
    const matchedLocale = toLocale(normalizedTag) ?? toLocale(normalizedTag.split("-")[0]);
    if (matchedLocale) return matchedLocale;
  }
  return undefined;
}

function parseAcceptLanguage(value: string | null) {
  if (!value) return [];
  return value
    .split(",")
    .map((entry) => {
      const [languageTag = "", quality = "q=1"] = entry.trim().split(";");
      return { languageTag, quality: Number(quality.trim().replace(/^q=/i, "")) };
    })
    .filter(({ quality }) => quality > 0)
    .toSorted((left, right) => right.quality - left.quality)
    .map(({ languageTag }) => languageTag);
}

defineCustomServerStrategy(strategyName, {
  getLocale: (request) => {
    const cookiePrefix = `${cookieName}=`;
    const localeCookie = request?.headers
      .get("cookie")
      ?.split(";")
      .map((entry) => entry.trim())
      .find((entry) => entry.startsWith(cookiePrefix))
      ?.slice(cookiePrefix.length);
    const cookieLocale = localeCookie ? toLocale(localeCookie) : undefined;
    return (
      cookieLocale ??
      resolveBrowserLocale(parseAcceptLanguage(request?.headers.get("accept-language") ?? null))
    );
  },
});

defineCustomClientStrategy(strategyName, {
  getLocale: () =>
    typeof navigator === "undefined" ? undefined : resolveBrowserLocale(navigator.languages),
  setLocale: () => undefined,
});

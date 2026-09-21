import { isLocale, type Locale } from "~/paraglide/runtime";

interface DocumentLanguageSearch {
  readonly lang?: Locale;
}

export function validateDocumentLanguageSearch(
  search: Record<string, unknown>,
): DocumentLanguageSearch {
  return typeof search.lang === "string" && isLocale(search.lang) ? { lang: search.lang } : {};
}

import { Button } from "@working-cv/design-system";
import { getLocale, setLocale, type Locale } from "~/paraglide/runtime";
import { m } from "~/paraglide/messages";

const languageOptions = [
  ["ko", "한국어"],
  ["en", "English"],
  ["ja", "日本語"],
  ["zh-Hans", "简体中文"],
  ["zh-Hant", "繁體中文"],
] as const satisfies ReadonlyArray<readonly [Locale, string]>;

export function LegalLanguageSelector() {
  const locale = getLocale();

  return (
    <nav
      aria-label={m.legal_language_selector_label()}
      className="mb-dimension-8 flex flex-wrap gap-dimension-2"
    >
      {languageOptions.map(([optionLocale, label]) => (
        <Button
          aria-current={optionLocale === locale ? "page" : undefined}
          key={optionLocale}
          onClick={() => setLocale(optionLocale)}
          size="small"
          variant={optionLocale === locale ? "primary" : "outline"}
        >
          {label}
        </Button>
      ))}
    </nav>
  );
}

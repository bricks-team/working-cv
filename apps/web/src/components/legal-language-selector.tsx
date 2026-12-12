import { Button, Select } from "@working-cv/design-system";
import { SelectorIcon } from "@working-cv/icon";
import { isLocale, type Locale } from "~/paraglide/runtime";
import { m } from "~/paraglide/messages";

const languageOptions = [
  ["ko", "한국어"],
  ["en", "English"],
  ["ja", "日本語"],
  ["zh-Hans", "简体中文"],
  ["zh-Hant", "繁體中文"],
] as const satisfies ReadonlyArray<readonly [Locale, string]>;

interface LegalLanguageSelectorProps {
  readonly locale: Locale;
  readonly onLocaleChange: (locale: Locale) => void;
}

export function LegalLanguageSelector({ locale, onLocaleChange }: LegalLanguageSelectorProps) {
  const selectedLanguage = languageOptions.find(([optionLocale]) => optionLocale === locale)?.[1];

  return (
    <Select.Root
      onValueChange={(value) => {
        if (isLocale(value) && value !== locale) onLocaleChange(value);
      }}
      value={locale}
    >
      <Select.Trigger
        aria-label={m.legal_language_selector_label({}, { locale })}
        className="max-sm:before:absolute max-sm:before:-inset-y-dimension-1 max-sm:before:inset-x-0 max-sm:before:content-['']"
        render={
          <Button
            size="large"
            suffix={<SelectorIcon />}
            type="button"
            variant="outline"
            weight="regular"
          />
        }
      >
        <Select.Value>{selectedLanguage}</Select.Value>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner align="end">
          <Select.Popup className="text-body-small">
            <Select.List>
              {languageOptions.map(([optionLocale, label]) => (
                <Select.Item
                  className="min-h-control-height-xlarge whitespace-nowrap text-body-small sm:min-h-control-height-medium"
                  key={optionLocale}
                  value={optionLocale}
                >
                  {label}
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

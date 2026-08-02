import { createContext, useContext, useMemo, type ReactNode } from "react";
import { defaultLocale, type Locale } from "~/i18n/routing";
import { createTranslator, getMessages, type Translator } from "./messages";

const defaultMessages = getMessages(defaultLocale);
const defaultTranslators = Object.fromEntries(
  Object.keys(defaultMessages).map((namespace) => [
    namespace,
    createTranslator(defaultMessages[namespace as keyof typeof defaultMessages], true),
  ]),
) as Record<string, Translator>;
const TranslationContext = createContext<Record<string, Translator> | null>(null);
const LocaleContext = createContext<Locale>(defaultLocale);

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo(() => {
    const source = getMessages(locale);
    return Object.fromEntries(
      Object.keys(source).map((namespace) => [
        namespace,
        createTranslator(source[namespace as keyof typeof source]),
      ]),
    ) as Record<string, Translator>;
  }, [locale]);

  return (
    <LocaleContext.Provider value={locale}>
      <TranslationContext.Provider value={value}>{children}</TranslationContext.Provider>
    </LocaleContext.Provider>
  );
}

export function useTranslations(namespace: string): Translator {
  return (
    useContext(TranslationContext)?.[namespace] ??
    defaultTranslators[namespace] ??
    createTranslator({})
  );
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

export { getMessages } from "./messages";
export type { Translator } from "./messages";

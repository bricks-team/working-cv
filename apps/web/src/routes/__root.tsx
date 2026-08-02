import { createRootRoute, Outlet } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getInitialLocale, persistLocale } from "~/lib/i18n/locale";
import { getMessages, I18nProvider, useTranslations } from "~/lib/i18n";
import { RelayProvider } from "~/providers/relay-provider";
import { ThemeProvider } from "~/providers/theme-provider";
import { ErrorContent } from "~/components/error-content";
import { NotFoundContent } from "~/components/not-found-content";

export const Route = createRootRoute({
  component: RootRoute,
  errorComponent: RootError,
  notFoundComponent: RootNotFound,
});

function RootRoute() {
  const [locale] = useState(() =>
    getInitialLocale({ cookie: document.cookie, language: navigator.language }),
  );

  useEffect(() => {
    persistLocale(locale);
    document.documentElement.lang = locale;
    document.title = getMessages(locale).metadata.description;
  }, [locale]);

  return (
    <ThemeProvider>
      <RelayProvider>
        <I18nProvider locale={locale}>
          <SkipLink />
          <main className="flex w-full min-w-0 flex-1 flex-col" id="main-content">
            <Outlet />
          </main>
        </I18nProvider>
      </RelayProvider>
    </ThemeProvider>
  );
}

function SkipLink() {
  const t = useTranslations("accessibility");
  return (
    <a
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:start-4 focus:z-toast focus:rounded focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:shadow-md"
      href="#main-content"
    >
      {t("skipToContent")}
    </a>
  );
}

function RootError({ reset }: { reset: () => void }) {
  const t = useTranslations("error");
  return (
    <ErrorContent
      description={t("description")}
      goHome={t("goHome")}
      retry={reset}
      title={t("title")}
      tryAgain={t("tryAgain")}
    />
  );
}

function RootNotFound() {
  const t = useTranslations("notFound");
  return <NotFoundContent description={t("description")} goHome={t("goHome")} title={t("title")} />;
}

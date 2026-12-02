import { createFileRoute } from "@tanstack/react-router";
import { DocumentPage } from "~/components/document-page";
import { getLocale } from "~/paraglide/runtime";
import contentEn from "~/content/legals/privacy.2026-09-26.en.md?raw";
import contentJa from "~/content/legals/privacy.2026-09-26.ja.md?raw";
import contentKo from "~/content/legals/privacy.2026-09-26.ko.md?raw";
import contentZhHans from "~/content/legals/privacy.2026-09-26.zh-Hans.md?raw";
import contentZhHant from "~/content/legals/privacy.2026-09-26.zh-Hant.md?raw";
import { createPageHead } from "~/lib/page-metadata";
import { m } from "~/paraglide/messages";
import { routes } from "~/constants/routes";
import { validateDocumentLanguageSearch } from "~/lib/i18n/document-language";

const contentMap = {
  en: contentEn,
  ja: contentJa,
  ko: contentKo,
  "zh-Hans": contentZhHans,
  "zh-Hant": contentZhHant,
} as const;

export const Route = createFileRoute("/legals/privacy")({
  component: PrivacyPolicyPage,
  head: ({ match: { search } }) =>
    createPageHead(m.page_title_privacy({}, { locale: search.lang }), {
      description: m.metadata_description({}, { locale: search.lang }),
      pathname: routes.legals.privacy,
    }),
  validateSearch: validateDocumentLanguageSearch,
});

function PrivacyPolicyPage() {
  const globalLocale = getLocale();
  const { lang } = Route.useSearch();
  const navigate = Route.useNavigate();
  const locale = lang ?? globalLocale;
  return (
    <DocumentPage
      locale={locale}
      markdown={contentMap[locale]}
      onLocaleChange={(nextLocale) =>
        void navigate({ replace: true, search: { lang: nextLocale }, to: "/legals/privacy" })
      }
    />
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { DocumentPage } from "~/components/document-page";
import { getLocale } from "~/paraglide/runtime";
import contentEn from "~/content/legals/terms.2026-08-23.en.md?raw";
import contentJa from "~/content/legals/terms.2026-08-23.ja.md?raw";
import contentKo from "~/content/legals/terms.2026-08-23.ko.md?raw";
import contentZhHans from "~/content/legals/terms.2026-08-23.zh-Hans.md?raw";
import contentZhHant from "~/content/legals/terms.2026-08-23.zh-Hant.md?raw";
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

export const Route = createFileRoute("/legals/terms")({
  component: TermsPage,
  head: ({ match: { search } }) =>
    createPageHead(m.page_title_terms({}, { locale: search.lang }), {
      description: m.metadata_description({}, { locale: search.lang }),
      pathname: routes.legals.terms,
    }),
  validateSearch: validateDocumentLanguageSearch,
});

function TermsPage() {
  const globalLocale = getLocale();
  const { lang } = Route.useSearch();
  const navigate = Route.useNavigate();
  const locale = lang ?? globalLocale;
  return (
    <DocumentPage
      locale={locale}
      markdown={contentMap[locale]}
      onLocaleChange={(nextLocale) =>
        void navigate({ replace: true, search: { lang: nextLocale }, to: "/legals/terms" })
      }
    />
  );
}

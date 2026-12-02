import { createFileRoute } from "@tanstack/react-router";
import { DocumentPage } from "~/components/document-page";
import { routes } from "~/constants/routes";
import { createPageHead } from "~/lib/page-metadata";
import { m } from "~/paraglide/messages";
import { FaqContent } from "./-components/faq-content";
import { getLocale } from "~/paraglide/runtime";
import { validateDocumentLanguageSearch } from "~/lib/i18n/document-language";

export const Route = createFileRoute("/faq")({
  component: FaqPage,
  head: ({ match: { search } }) =>
    createPageHead(m.page_title_faq({}, { locale: search.lang }), {
      description: m.faq_description({}, { locale: search.lang }),
      pathname: routes.faq,
    }),
  validateSearch: validateDocumentLanguageSearch,
});

function FaqPage() {
  const globalLocale = getLocale();
  const { lang } = Route.useSearch();
  const navigate = Route.useNavigate();
  const locale = lang ?? globalLocale;
  return (
    <DocumentPage
      locale={locale}
      onLocaleChange={(nextLocale) =>
        void navigate({ replace: true, search: { lang: nextLocale }, to: "/faq" })
      }
    >
      <FaqContent locale={locale} />
    </DocumentPage>
  );
}

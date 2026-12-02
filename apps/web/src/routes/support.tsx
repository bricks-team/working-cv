import { createFileRoute } from "@tanstack/react-router";
import { DocumentPage } from "~/components/document-page";
import { routes } from "~/constants/routes";
import { createPageHead } from "~/lib/page-metadata";
import { m } from "~/paraglide/messages";
import { SupportContent } from "./-components/support-content";
import { getLocale } from "~/paraglide/runtime";
import { validateDocumentLanguageSearch } from "~/lib/i18n/document-language";

export const Route = createFileRoute("/support")({
  component: SupportPage,
  head: ({ match: { search } }) =>
    createPageHead(m.page_title_support({}, { locale: search.lang }), {
      description: m.support_description({}, { locale: search.lang }),
      pathname: routes.support,
    }),
  validateSearch: validateDocumentLanguageSearch,
});

function SupportPage() {
  const globalLocale = getLocale();
  const { lang } = Route.useSearch();
  const navigate = Route.useNavigate();
  const locale = lang ?? globalLocale;
  return (
    <DocumentPage
      locale={locale}
      onLocaleChange={(nextLocale) =>
        void navigate({ replace: true, search: { lang: nextLocale }, to: "/support" })
      }
    >
      <SupportContent locale={locale} />
    </DocumentPage>
  );
}

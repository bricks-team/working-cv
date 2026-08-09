import { createFileRoute } from "@tanstack/react-router";
import { DocumentPage } from "~/components/document-page";
import { getLocale } from "~/paraglide/runtime";
import contentEn from "~/content/legals/terms.2026-08-10.en.md?raw";
import contentKo from "~/content/legals/terms.2026-08-10.ko.md?raw";
import { createPageHead } from "~/lib/page-metadata";
import { m } from "~/paraglide/messages";
import { routes } from "~/constants/routes";

const contentMap = { en: contentEn, ko: contentKo } as const;

export const Route = createFileRoute("/legals/terms")({
  component: TermsPage,
  head: () =>
    createPageHead(m.page_title_terms(), {
      description: m.metadata_description(),
      pathname: routes.legals.terms,
    }),
});

function TermsPage() {
  const locale = getLocale();
  return <DocumentPage markdown={contentMap[locale]} />;
}

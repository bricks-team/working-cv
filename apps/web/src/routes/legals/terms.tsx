import { createFileRoute } from "@tanstack/react-router";
import { DocumentPage } from "~/components/document-page";
import { getLocale } from "~/paraglide/runtime";
import contentEn from "~/content/legals/terms.2026-08-16.en.md?raw";
import contentJa from "~/content/legals/terms.2026-08-16.ja.md?raw";
import contentKo from "~/content/legals/terms.2026-08-16.ko.md?raw";
import contentZhHans from "~/content/legals/terms.2026-08-16.zh-Hans.md?raw";
import contentZhHant from "~/content/legals/terms.2026-08-16.zh-Hant.md?raw";
import { createPageHead } from "~/lib/page-metadata";
import { m } from "~/paraglide/messages";
import { routes } from "~/constants/routes";

const contentMap = {
  en: contentEn,
  ja: contentJa,
  ko: contentKo,
  "zh-Hans": contentZhHans,
  "zh-Hant": contentZhHant,
} as const;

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

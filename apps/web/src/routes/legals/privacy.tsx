import { createFileRoute } from "@tanstack/react-router";
import { DocumentPage } from "~/components/document-page";
import { getLocale } from "~/paraglide/runtime";
import contentEn from "~/content/legals/privacy.2026-08-10.en.md?raw";
import contentJa from "~/content/legals/privacy.2026-08-10.ja.md?raw";
import contentKo from "~/content/legals/privacy.2026-08-10.ko.md?raw";
import contentZhHans from "~/content/legals/privacy.2026-08-10.zh-Hans.md?raw";
import contentZhHant from "~/content/legals/privacy.2026-08-10.zh-Hant.md?raw";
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

export const Route = createFileRoute("/legals/privacy")({
  component: PrivacyPolicyPage,
  head: () =>
    createPageHead(m.page_title_privacy(), {
      description: m.metadata_description(),
      pathname: routes.legals.privacy,
    }),
});

function PrivacyPolicyPage() {
  const locale = getLocale();
  return <DocumentPage markdown={contentMap[locale]} />;
}

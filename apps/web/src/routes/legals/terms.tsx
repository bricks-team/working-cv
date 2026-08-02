import { createFileRoute } from "@tanstack/react-router";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { DocumentPage } from "~/components/document-page";
import { useLocale } from "~/lib/i18n";
import { content as contentEn } from "~/content/legals/terms.en";
import { content as contentKo } from "~/content/legals/terms.ko";

const contentMap = { en: contentEn, ko: contentKo } as const;

export const Route = createFileRoute("/legals/terms")({
  component: TermsPage,
});

function TermsPage() {
  const locale = useLocale();
  return (
    <DocumentPage>
      <Markdown remarkPlugins={[remarkGfm]}>{contentMap[locale]}</Markdown>
    </DocumentPage>
  );
}

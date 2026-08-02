import { createFileRoute } from "@tanstack/react-router";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { DocumentPage } from "~/components/document-page";
import { getLocale } from "~/paraglide/runtime";
import { content as contentEn } from "~/content/legals/privacy.en";
import { content as contentKo } from "~/content/legals/privacy.ko";

const contentMap = { en: contentEn, ko: contentKo } as const;

export const Route = createFileRoute("/legals/privacy")({
  component: PrivacyPolicyPage,
});

function PrivacyPolicyPage() {
  const locale = getLocale();
  return (
    <DocumentPage>
      <Markdown remarkPlugins={[remarkGfm]}>{contentMap[locale]}</Markdown>
    </DocumentPage>
  );
}

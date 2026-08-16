import { createFileRoute } from "@tanstack/react-router";
import { DocumentPage } from "~/components/document-page";
import { routes } from "~/constants/routes";
import { createPageHead } from "~/lib/page-metadata";
import { m } from "~/paraglide/messages";
import { SecurityFaqContent } from "./-components/security-faq-content";

export const Route = createFileRoute("/faq")({
  component: FaqPage,
  head: () =>
    createPageHead(m.page_title_faq(), {
      description: m.faq_description(),
      pathname: routes.faq,
    }),
});

function FaqPage() {
  return (
    <DocumentPage>
      <SecurityFaqContent />
    </DocumentPage>
  );
}

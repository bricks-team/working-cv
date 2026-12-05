import { createFileRoute } from "@tanstack/react-router";
import { MyCvPending } from "./-components/my-cv-pending";
import { ErrorContent } from "~/components/error-content";
import { routes } from "~/constants/routes";
import { createPageHead } from "~/lib/page-metadata";
import { m } from "~/paraglide/messages";

export const Route = createFileRoute("/_workspace/me")({
  ssr: "data-only",
  errorComponent: () => <ErrorContent />,
  pendingComponent: MyCvPending,
  head: () =>
    createPageHead(m.dashboard_view_my_cv(), {
      description: m.dashboard_view_my_cv(),
      noindex: true,
      pathname: routes.me,
    }),
});

import { createFileRoute } from "@tanstack/react-router";
import { CvViewSkeleton } from "~/components/cv-view-skeleton";
import { routes } from "~/constants/routes";
import { createPageHead } from "~/lib/page-metadata";
import { m } from "~/paraglide/messages";

export const Route = createFileRoute("/_workspace/me")({
  ssr: "data-only",
  pendingComponent: CvViewSkeleton,
  head: () =>
    createPageHead(m.dashboard_view_my_cv(), {
      description: m.dashboard_view_my_cv(),
      noindex: true,
      pathname: routes.me,
    }),
});

import { DashboardPanelSkeleton } from "./dashboard/-components/dashboard-skeleton";
import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { getActiveSection, parseDashboardSearch } from "./dashboard/-components/dashboard-sections";
import { routes } from "~/constants/routes";
import { m } from "~/paraglide/messages";
import { createPageHead } from "~/lib/page-metadata";

export const Route = createFileRoute("/_workspace/dashboard")({
  ssr: "data-only",
  pendingComponent: DashboardPending,
  head: () =>
    createPageHead(m.page_title_dashboard(), {
      description: m.metadata_description(),
      pathname: routes.dashboard,
    }),
  validateSearch: parseDashboardSearch,
});

function DashboardPending() {
  const search = useRouterState({ select: (state) => state.location.search });
  return <DashboardPanelSkeleton activeSection={getActiveSection(search.section) ?? "profile"} />;
}

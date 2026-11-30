import { DashboardPanelSkeleton } from "./dashboard/-components/dashboard-skeleton";
import { createFileRoute, useRouterState } from "@tanstack/react-router";
import type { DashboardEditorSection } from "./dashboard/-components/dashboard-sections";
import { routes } from "~/constants/routes";
import { m } from "~/paraglide/messages";
import { createPageHead } from "~/lib/page-metadata";

const dashboardSections = [
  "profile",
  "positions",
  "educations",
  "projects",
  "certifications",
  "papers",
  "awards",
  "settings",
] as const satisfies readonly DashboardEditorSection[];
type DashboardSearch = { section?: DashboardEditorSection };

export function getActiveSection(value: unknown): DashboardEditorSection | undefined {
  return dashboardSections.includes(value as DashboardEditorSection)
    ? (value as DashboardEditorSection)
    : undefined;
}

export const Route = createFileRoute("/_workspace/dashboard")({
  ssr: "data-only",
  pendingComponent: DashboardPending,
  head: () =>
    createPageHead(m.page_title_dashboard(), {
      description: m.metadata_description(),
      pathname: routes.dashboard,
    }),
  validateSearch: (search: Record<string, unknown>): DashboardSearch => {
    const section = getActiveSection(search.section);
    return section ? { section } : {};
  },
});

function DashboardPending() {
  const search = useRouterState({ select: (state) => state.location.search });
  return <DashboardPanelSkeleton activeSection={getActiveSection(search.section) ?? "profile"} />;
}

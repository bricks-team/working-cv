import { cvSectionIds } from "@working-cv/cv-document";
import { DashboardPanelSkeleton } from "./dashboard/-components/dashboard-skeleton";
import { createFileRoute, useRouterState } from "@tanstack/react-router";
import type { DashboardEditorSection } from "./dashboard/-components/dashboard-sections";
import { resolveSettingsTab, type SettingsTab } from "./dashboard/-components/settings-tabs";
import { routes } from "~/constants/routes";
import { m } from "~/paraglide/messages";
import { createPageHead } from "~/lib/page-metadata";

const dashboardSections = [
  "profile",
  ...cvSectionIds,
  "settings",
] as const satisfies readonly DashboardEditorSection[];
type DashboardSearch = { section?: DashboardEditorSection; tab?: SettingsTab };

export function getActiveSection(value: unknown): DashboardEditorSection | undefined {
  return dashboardSections.find((section) => section === value);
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
    if (section === "settings" && search.tab !== undefined)
      return { section, tab: resolveSettingsTab(search.tab) };
    return section ? { section } : {};
  },
});

function DashboardPending() {
  const search = useRouterState({ select: (state) => state.location.search });
  return <DashboardPanelSkeleton activeSection={getActiveSection(search.section) ?? "profile"} />;
}

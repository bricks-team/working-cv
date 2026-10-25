import { createLazyFileRoute, getRouteApi, useRouterState } from "@tanstack/react-router";
import { DashboardPanelSkeleton } from "./dashboard/-components/dashboard-skeleton";
import { DashboardRoot } from "./dashboard/-components/dashboard-root";
import { useWorkspaceProfile } from "./dashboard/-hooks/use-workspace-identity";
import { getActiveSection } from "./_workspace.dashboard";

const dashboardRoute = getRouteApi("/_workspace/dashboard");

export const Route = createLazyFileRoute("/_workspace/dashboard")({
  component: DashboardRoute,
  pendingComponent: DashboardPending,
});

function DashboardRoute() {
  const identity = useWorkspaceProfile();
  const search = dashboardRoute.useSearch();
  const section = getActiveSection(search.section) ?? "profile";

  return (
    <DashboardRoot
      activeSection={section}
      avatarUrl={identity.avatarUrl}
      handle={identity.handle}
    />
  );
}

function DashboardPending() {
  const search = useRouterState({ select: (state) => state.location.search });
  return <DashboardPanelSkeleton activeSection={getActiveSection(search.section) ?? "profile"} />;
}

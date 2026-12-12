import { createLazyFileRoute, getRouteApi } from "@tanstack/react-router";
import { DashboardRoot } from "./dashboard/-components/dashboard-root";
import { isAccountSettings } from "./dashboard/-components/settings-tabs";
import { useWorkspaceProfile } from "./dashboard/-hooks/use-workspace-identity";
import { getActiveSection } from "./dashboard/-components/dashboard-sections";

const dashboardRoute = getRouteApi("/_workspace/dashboard");

export const Route = createLazyFileRoute("/_workspace/dashboard")({
  component: DashboardRoute,
});

function DashboardRoute() {
  const identity = useWorkspaceProfile();
  const search = dashboardRoute.useSearch();
  const section = getActiveSection(search.section) ?? "profile";

  return (
    <DashboardRoot
      activeSection={section}
      resumeId={
        isAccountSettings(section, search.tab) ? identity.publicationResumeId : search.resume
      }
      avatarUrl={identity.avatarUrl}
      handle={identity.handle}
    />
  );
}

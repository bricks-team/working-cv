import { createFileRoute, redirect, useRouterState } from "@tanstack/react-router";
import { DashboardSkeleton } from "./-components/dashboard-skeleton";
import { DashboardRoot } from "./-components/dashboard-root";
import type { DashboardEditorSection } from "./-components/dashboard-sections";
import { routes } from "~/constants/routes";
import { getServerSession } from "~/lib/session.functions";
import { m } from "~/paraglide/messages";
import { createPageHead } from "~/lib/page-metadata";

const dashboardSections = [
  "profile",
  "positions",
  "educations",
  "projects",
  "certifications",
  "settings",
] as const satisfies readonly DashboardEditorSection[];
type DashboardSearch = { section?: DashboardEditorSection };

export function getActiveSection(value: unknown): DashboardEditorSection | undefined {
  return dashboardSections.includes(value as DashboardEditorSection)
    ? (value as DashboardEditorSection)
    : undefined;
}

export const Route = createFileRoute("/dashboard")({
  ssr: "data-only",
  loader: async () => {
    const session = await getServerSession();
    if (!session) {
      throw redirect({ to: routes.login });
    }
    if (!session.user.username) {
      throw redirect({ to: routes.onboarding });
    }
    return { session };
  },
  component: DashboardRoute,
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

function DashboardRoute() {
  const { session } = Route.useLoaderData();
  const search = Route.useSearch();
  const section = getActiveSection(search.section) ?? "profile";

  return (
    <DashboardRoot
      activeSection={section}
      avatarUrl={session.user.image ?? undefined}
      handle={session.user.username ?? ""}
    />
  );
}

function DashboardPending() {
  const search = useRouterState({ select: (state) => state.location.search });
  return (
    <DashboardSkeleton
      activeSection={getActiveSection(search.section)}
      loadingLabel={m.dashboard_loading()}
      sectionsLabel={m.dashboard_sections()}
    />
  );
}

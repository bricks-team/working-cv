import { createFileRoute, redirect } from "@tanstack/react-router";
import { DashboardRoot } from "./-components/dashboard-root";
import { DashboardSkeleton } from "./-components/dashboard-skeleton";
import type { DashboardSection } from "./-components/dashboard-sections";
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
] as const satisfies readonly DashboardSection[];
type DashboardSearch = { section?: DashboardSection };

function getActiveSection(value: unknown): DashboardSection | undefined {
  return dashboardSections.includes(value as DashboardSection)
    ? (value as DashboardSection)
    : undefined;
}

export const Route = createFileRoute("/dashboard")({
  ssr: "data-only",
  beforeLoad: async () => {
    const session = await getServerSession();
    if (!session) {
      throw redirect({ to: routes.login });
    }
    if (!session.user.username || !session.user.id) {
      throw redirect({ to: routes.onboarding });
    }
    return { session };
  },
  component: DashboardRoute,
  head: () =>
    createPageHead(m.page_title_dashboard(), {
      description: m.metadata_description(),
      pathname: routes.dashboard,
    }),
  pendingComponent: DashboardPending,
  validateSearch: (search: Record<string, unknown>): DashboardSearch => {
    const section = getActiveSection(search.section);
    return section ? { section } : {};
  },
});

function DashboardPending() {
  const { section = "profile" } = Route.useSearch();

  return (
    <DashboardSkeleton
      activeSection={section}
      loadingLabel={m.dashboard_loading()}
      sectionsLabel={m.dashboard_sections()}
    />
  );
}

function DashboardRoute() {
  const { session } = Route.useRouteContext();
  const { section = "profile" } = Route.useSearch();

  return (
    <DashboardRoot
      activeSection={section}
      avatarUrl={session.user.image ?? undefined}
      handle={session.user.username ?? ""}
      userId={session.user.id}
    />
  );
}

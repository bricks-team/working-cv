import { createFileRoute, redirect } from "@tanstack/react-router";
import { DashboardRoot } from "~/app/(protected)/dashboard/_components/dashboard-root";
import type { DashboardSection } from "~/app/(protected)/dashboard/_components/dashboard-sections";
import { routes } from "~/constants/routes";
import { getSession } from "~/lib/browser-api/client";

const dashboardSections = [
  "profile",
  "positions",
  "projects",
  "settings",
] as const satisfies readonly DashboardSection[];
type DashboardSearch = { section?: DashboardSection };

function getActiveSection(value: unknown): DashboardSection | undefined {
  return dashboardSections.includes(value as DashboardSection)
    ? (value as DashboardSection)
    : undefined;
}

export const Route = createFileRoute("/dashboard")({
  beforeLoad: async () => {
    const session = await getSession();
    if (!session) {
      throw redirect({ to: routes.login });
    }
    if (!session.user.username || !session.user.id) {
      throw redirect({ to: routes.onboarding });
    }
    return { session };
  },
  component: DashboardRoute,
  validateSearch: (search: Record<string, unknown>): DashboardSearch => {
    const section = getActiveSection(search.section);
    return section ? { section } : {};
  },
});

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

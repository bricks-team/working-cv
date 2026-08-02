import { createFileRoute, redirect } from "@tanstack/react-router";
import { DashboardRoot } from "~/app/(protected)/dashboard/_components/dashboard-root";
import type { CvSection } from "~/components/cv-view";
import { routes } from "~/constants/routes";
import { getSession } from "~/lib/browser-api/client";

const dashboardSections = [
  "profile",
  "positions",
  "projects",
] as const satisfies readonly CvSection[];
type DashboardSearch = { section?: CvSection };

function getActiveSection(value: unknown): CvSection | undefined {
  return dashboardSections.includes(value as CvSection) ? (value as CvSection) : undefined;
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

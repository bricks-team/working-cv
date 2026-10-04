import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { UsernameSetupSkeleton } from "./-components/username-setup-skeleton";
import { routes } from "~/constants/routes";
import { getServerSession } from "~/lib/session.functions";
import { createPageHead } from "~/lib/page-metadata";
import { m } from "~/paraglide/messages";

export const Route = createFileRoute("/onboarding")({
  beforeLoad: async () => {
    const session = await getServerSession();
    if (!session) {
      throw redirect({ to: routes.login });
    }
    return { session };
  },
  component: () => <Outlet />,
  pendingComponent: UsernameSetupSkeleton,
  head: () =>
    createPageHead(m.page_title_onboarding(), {
      description: m.metadata_description(),
      pathname: routes.onboarding,
    }),
});

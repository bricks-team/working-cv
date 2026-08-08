import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { routes } from "~/constants/routes";
import { getServerSession } from "~/lib/session.functions";
import { createPageHead } from "~/lib/page-metadata";
import { m } from "~/paraglide/messages";

export const Route = createFileRoute("/onboarding")({
  beforeLoad: async () => {
    if (!(await getServerSession())) {
      throw redirect({ to: routes.login });
    }
  },
  component: () => <Outlet />,
  head: () =>
    createPageHead(m.page_title_onboarding(), {
      description: m.metadata_description(),
      pathname: routes.onboarding,
    }),
});

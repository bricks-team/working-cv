import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { routes } from "~/constants/routes";
import { getSession } from "~/lib/browser-api/client";

export const Route = createFileRoute("/onboarding")({
  beforeLoad: async () => {
    if (!(await getSession())) {
      throw redirect({ to: routes.login });
    }
  },
  component: () => <Outlet />,
});

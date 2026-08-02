import { createFileRoute, redirect } from "@tanstack/react-router";
import { LoginContent } from "~/app/(public)/login/_components/login-content";
import { routes } from "~/constants/routes";
import { getSession } from "~/lib/browser-api/client";

export const Route = createFileRoute("/login")({
  beforeLoad: async () => {
    if (await getSession()) {
      throw redirect({ to: routes.dashboard });
    }
  },
  component: LoginContent,
});

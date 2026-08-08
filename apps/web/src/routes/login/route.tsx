import { createFileRoute, redirect } from "@tanstack/react-router";
import { LoginContent } from "./-components/login-content";
import { routes } from "~/constants/routes";
import { getSession } from "~/lib/browser-api/client";
import { createPageHead } from "~/lib/page-metadata";
import { m } from "~/paraglide/messages";

export const Route = createFileRoute("/login")({
  beforeLoad: async () => {
    if (await getSession()) {
      throw redirect({ to: routes.dashboard });
    }
  },
  component: LoginContent,
  head: () =>
    createPageHead(m.page_title_login(), {
      description: m.metadata_description(),
      pathname: routes.login,
    }),
});

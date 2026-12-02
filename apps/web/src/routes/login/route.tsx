import { createFileRoute, redirect } from "@tanstack/react-router";
import { LoginContent, LoginSkeleton } from "./-components/login-content";
import { routes } from "~/constants/routes";
import { getServerSession } from "~/lib/session.functions";
import { createPageHead } from "~/lib/page-metadata";
import { m } from "~/paraglide/messages";
import { validateAuthCallbackSearch } from "./-components/login-callback";

export const Route = createFileRoute("/login")({
  beforeLoad: async ({ search }) => {
    if (await getServerSession()) {
      if (search.callbackUrl) {
        throw redirect({ href: search.callbackUrl });
      }
      throw redirect({ to: routes.dashboard });
    }
  },
  component: LoginRoute,
  pendingComponent: LoginSkeleton,
  head: () =>
    createPageHead(m.page_title_login(), {
      description: m.metadata_description(),
      pathname: routes.login,
    }),
  validateSearch: validateAuthCallbackSearch,
});

function LoginRoute() {
  const { callbackUrl } = Route.useSearch();
  return <LoginContent callbackUrl={callbackUrl} />;
}

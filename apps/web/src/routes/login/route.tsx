import { createFileRoute, redirect } from "@tanstack/react-router";
import { LoginContent, LoginSkeleton } from "./-components/login-content";
import { routes } from "~/constants/routes";
import { getServerSession } from "~/lib/session.functions";
import { createPageHead } from "~/lib/page-metadata";
import { m } from "~/paraglide/messages";
import { parseLoginCallbackUrl } from "./-components/login-callback";

type LoginSearch = { callbackUrl?: string };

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
  validateSearch: (search: Record<string, unknown>): LoginSearch => {
    const callbackUrl = parseLoginCallbackUrl(search.callbackUrl);
    return callbackUrl ? { callbackUrl } : {};
  },
});

function LoginRoute() {
  const { callbackUrl } = Route.useSearch();
  return <LoginContent callbackUrl={callbackUrl} />;
}

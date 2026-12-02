import { createFileRoute, redirect } from "@tanstack/react-router";
import { routes } from "~/constants/routes";
import { LegalSetup } from "./-components/legal-setup";
import { UsernameSetup } from "./-components/username-setup";

export const Route = createFileRoute("/onboarding/getting-started")({
  beforeLoad: ({ context: { session }, search }) => {
    if (session.legalAccepted && session.user.username) {
      if (search.callbackUrl) throw redirect({ href: search.callbackUrl });
      throw redirect({ replace: true, to: routes.dashboard });
    }
  },
  component: GettingStartedRoute,
});

function GettingStartedRoute() {
  const { session } = Route.useRouteContext();
  const { callbackUrl } = Route.useSearch();
  return session.legalAccepted ? <UsernameSetup callbackUrl={callbackUrl} /> : <LegalSetup />;
}

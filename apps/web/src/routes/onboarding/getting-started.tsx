import { createFileRoute, Navigate, redirect } from "@tanstack/react-router";
import { LegalSetup } from "./-components/legal-setup";
import { UsernameSetup } from "./-components/username-setup";

export const Route = createFileRoute("/onboarding/getting-started")({
  beforeLoad: ({ context, search }) => {
    if (context.session.legalAccepted && context.session.user.username && search.callbackUrl) {
      throw redirect({ href: search.callbackUrl });
    }
  },
  component: GettingStartedRoute,
});

function GettingStartedRoute() {
  const { session } = Route.useRouteContext();
  const { callbackUrl } = Route.useSearch();
  return !session.legalAccepted ? (
    <LegalSetup />
  ) : session?.user.username ? (
    <Navigate replace to="/dashboard" />
  ) : (
    <UsernameSetup callbackUrl={callbackUrl} />
  );
}

import { createFileRoute, Navigate } from "@tanstack/react-router";
import { UsernameSetup } from "./-components/username-setup";

export const Route = createFileRoute("/onboarding/getting-started")({
  component: GettingStartedRoute,
});

function GettingStartedRoute() {
  const { session } = Route.useRouteContext();
  return session?.user.username ? <Navigate replace to="/dashboard" /> : <UsernameSetup />;
}

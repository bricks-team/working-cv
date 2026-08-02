import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { UsernameSetup } from "~/app/(protected)/onboarding/_components/username-setup";
import type { ServerSession } from "~/lib/browser-api/client";
import { getSession } from "~/lib/browser-api/client";

export const Route = createFileRoute("/onboarding/getting-started")({
  component: GettingStartedRoute,
});

function GettingStartedRoute() {
  const [session, setSession] = useState<ServerSession | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    void getSession().then((nextSession) => {
      setSession(nextSession);
      setLoaded(true);
    });
  }, []);
  if (!loaded) return <div aria-busy="true" className="min-h-dvh" />;
  return session?.user.username ? <Navigate replace to="/dashboard" /> : <UsernameSetup />;
}

import { createFileRoute, redirect } from "@tanstack/react-router";
import { WorkspacePending } from "./-components/workspace-pending";
import { routes } from "~/constants/routes";
import { getServerSession } from "~/lib/session.functions";

export const Route = createFileRoute("/_workspace")({
  ssr: "data-only",
  pendingComponent: WorkspacePending,
  shouldReload: ({ cause }) => cause !== "stay",
  loader: async () => {
    const session = await getServerSession();
    if (!session) throw redirect({ to: routes.login });
    if (!session.legalAccepted || !session.user.username) throw redirect({ to: routes.onboarding });
    return { session };
  },
});

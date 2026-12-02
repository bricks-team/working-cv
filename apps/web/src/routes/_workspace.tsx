import { createFileRoute, redirect, retainSearchParams } from "@tanstack/react-router";
import { routes } from "~/constants/routes";
import { getServerSession } from "~/lib/session.functions";

export const Route = createFileRoute("/_workspace")({
  validateSearch: ({ resume }): { resume?: string } =>
    resume === undefined || resume === ""
      ? {}
      : { resume: typeof resume === "string" ? resume : JSON.stringify(resume) },
  search: { middlewares: [retainSearchParams(["resume"])] },
  shouldReload: ({ cause }) => cause !== "stay",
  loader: async () => {
    const session = await getServerSession();
    if (!session) throw redirect({ to: routes.login });
    if (!session.legalAccepted || !session.user.username) throw redirect({ to: routes.onboarding });
    return { session };
  },
});

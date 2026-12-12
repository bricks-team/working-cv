import { createFileRoute, redirect, retainSearchParams } from "@tanstack/react-router";
import { routes } from "~/constants/routes";
import { getServerSession } from "~/lib/session.functions";
import { validateAuthCallbackSearch } from "./login/-components/login-callback";

export const Route = createFileRoute("/_workspace")({
  validateSearch: ({ resume }): { resume?: string } =>
    resume === undefined || resume === ""
      ? {}
      : { resume: typeof resume === "string" ? resume : JSON.stringify(resume) },
  search: { middlewares: [retainSearchParams(["resume"])] },
  shouldReload: ({ cause }) => cause !== "stay",
  loader: {
    staleReloadMode: "blocking",
    handler: async ({ location }) => {
      const session = await getServerSession();
      if (!session?.legalAccepted || !session.user.username) {
        throw redirect({
          to: session ? routes.onboarding : routes.login,
          search: validateAuthCallbackSearch({ callbackUrl: location.href }),
        });
      }
      return { session };
    },
  },
});

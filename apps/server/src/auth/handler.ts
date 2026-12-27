import { getAuth, isActiveUser, type Auth } from "./auth";
import { hasLegalAcceptance } from "./legal-acceptance";
import type { ServerBindings } from "~/platform/env";

function accountDeletionResponse() {
  return new Response("Account deletion is pending", {
    status: 403,
    headers: { "cache-control": "no-store" },
  });
}

export function createRuntimeAuthHandler(bindings: ServerBindings) {
  return async (request: Request): Promise<Response> => {
    if (request.method === "GET" && new URL(request.url).pathname === "/api/auth/get-session") {
      const auth = await getAuth(bindings, "session-read");
      const response = await auth.handler(request);
      if (response.ok) {
        const session = await response
          .clone()
          .json<Awaited<ReturnType<Auth["api"]["getSession"]>>>();
        if (session) {
          const [active, legalAccepted] = await Promise.all([
            isActiveUser(bindings, session.user.id),
            hasLegalAcceptance(bindings, session.user.id),
          ]);
          if (!active) return accountDeletionResponse();
          const headers = new Headers(response.headers);
          headers.set("cache-control", "private, no-store");
          return Response.json({ ...session, legalAccepted }, { status: response.status, headers });
        }
      }
      return response;
    }
    const auth = await getAuth(bindings);
    if (request.headers.has("cookie")) {
      const session = await auth.api.getSession({
        headers: request.headers,
        query: { disableRefresh: true },
      });
      if (session && !(await isActiveUser(bindings, session.user.id))) {
        return accountDeletionResponse();
      }
    }
    return auth.handler(request);
  };
}

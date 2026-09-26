type RequestHandler = (request: Request) => Response | Promise<Response>;

import { createRuntimeAccountHandler, resumePendingAccountDeletions } from "./account";
import { getAuth, isActiveUser } from "./auth";
import { createRuntimeAvatarHandler } from "./avatar";
import { createRuntimeAvatarLifecycle } from "./avatar-lifecycle";
import { createCorsPolicy, handleCors, withCors } from "./cors";
import { createDevAuthHandler, type DevAuthHandler } from "./dev-auth";
import { parseServerEnv, requireDbBinding, type ServerBindings } from "./env";
import { createGraphQLHandler } from "./graphql/handler";
import { createEventsHandler } from "./events";
import { createLegalAcceptanceHandler } from "./legal-acceptance";
import { createRuntimeCompanyLogoHandler } from "./company-logo";
import { createRuntimeCvImageHandler, createRuntimeCvImageLifecycle } from "./cv-image";
import { getDb } from "./db";
import { createRuntimeCvViewHandler, pruneCvViewRetention, VIEW_ROUTE } from "./cv-views";
import { observeOperation } from "./operation-logging";
import { resumeOrphanedOAuthState } from "./oauth-connections";
import { createRuntimeMediaWriteService } from "./media-write";

interface ServerDependencies {
  allowedOrigins?: string;
  handleAccount: RequestHandler;
  handleAvatar: RequestHandler;
  handleAuth: RequestHandler;
  handleCompanyLogo: RequestHandler;
  handleCvImage: RequestHandler;
  handleCvView: RequestHandler;
  handleDevAuth: DevAuthHandler;
  handleEvents: RequestHandler;
  handleGraphQL: RequestHandler;
  handleLegalAcceptance: RequestHandler;
}

export function createServer({
  allowedOrigins = "",
  handleAccount,
  handleAvatar,
  handleAuth,
  handleCompanyLogo,
  handleCvImage,
  handleCvView,
  handleDevAuth,
  handleEvents,
  handleGraphQL,
  handleLegalAcceptance,
}: ServerDependencies) {
  const corsPolicy = createCorsPolicy(allowedOrigins);
  return {
    fetch(request: Request): Response | Promise<Response> {
      const preflight = handleCors(request, corsPolicy);
      if (preflight) {
        return preflight;
      }
      const { pathname } = new URL(request.url);
      let response: Response | Promise<Response>;
      if (pathname === "/health" && request.method === "GET") {
        response = Response.json({ status: "ok" });
      } else if (pathname === "/api/avatar" || pathname.startsWith("/avatars/")) {
        response = handleAvatar(request);
      } else if (pathname.startsWith("/company-logos/")) {
        response = handleCompanyLogo(request);
      } else if (
        pathname === "/api/cv-images" ||
        pathname.startsWith("/api/cv-images/") ||
        pathname.startsWith("/cv-images/")
      ) {
        response = handleCvImage(request);
      } else if (pathname === VIEW_ROUTE) {
        response = handleCvView(request);
      } else if (pathname === "/api/account" || pathname.startsWith("/api/account/")) {
        response = handleAccount(request);
      } else if (pathname === "/api/graphql") {
        response = handleGraphQL(request);
      } else if (pathname === "/api/events") {
        response = handleEvents(request);
      } else if (pathname === "/api/legal-acceptance") {
        response = handleLegalAcceptance(request);
      } else if (pathname === "/api/dev/login") {
        response = handleDevAuth(request);
      } else if (pathname === "/api/auth" || pathname.startsWith("/api/auth/")) {
        response = handleAuth(request);
      } else {
        response = new Response("Not Found", { status: 404 });
      }
      return Promise.resolve(response).then((resolved) => withCors(request, resolved, corsPolicy));
    },
  };
}

const runtimeByDatabase = new WeakMap<D1Database, ReturnType<typeof createServer>>();

function getRuntime(bindings: ServerBindings) {
  const database = requireDbBinding(bindings.DB);
  const cached = runtimeByDatabase.get(database);
  if (cached) {
    return cached;
  }
  const server = createServer({
    allowedOrigins: parseServerEnv(bindings).WEB_ORIGINS,
    handleAccount: createRuntimeAccountHandler(bindings),
    handleAvatar: createRuntimeAvatarHandler(bindings),
    handleAuth: async (request) => {
      const auth = await getAuth(bindings);
      if (request.headers.has("cookie")) {
        const session = await auth.api.getSession({ headers: request.headers });
        if (session && !(await isActiveUser(bindings, session.user.id))) {
          return new Response("Account deletion is pending", {
            status: 403,
            headers: { "cache-control": "no-store" },
          });
        }
      }
      return auth.handler(request);
    },
    handleCompanyLogo: createRuntimeCompanyLogoHandler(bindings),
    handleCvImage: createRuntimeCvImageHandler(bindings),
    handleCvView: createRuntimeCvViewHandler(bindings),
    handleDevAuth: createDevAuthHandler(bindings),
    handleEvents: createEventsHandler(bindings),
    handleGraphQL: createGraphQLHandler(bindings),
    handleLegalAcceptance: createLegalAcceptanceHandler(bindings),
  });
  runtimeByDatabase.set(database, server);
  return server;
}

const application = {
  fetch(request: Request, bindings: ServerBindings): Promise<Response> {
    return Promise.resolve(getRuntime(bindings).fetch(request));
  },
  async scheduled(event: ScheduledController, bindings: ServerBindings): Promise<void> {
    const operations = [
      observeOperation("cron.deletion_cleanup", async () => {
        const cleanup = await Promise.allSettled([
          resumePendingAccountDeletions(bindings),
          resumeOrphanedOAuthState(bindings),
          createRuntimeCvImageLifecycle(bindings).resume(),
          createRuntimeAvatarLifecycle(bindings, (userId) =>
            isActiveUser(bindings, userId),
          ).resume(),
          createRuntimeMediaWriteService(bindings, (userId) =>
            isActiveUser(bindings, userId),
          ).resume(),
        ]);
        if (cleanup.some((result) => result.status === "rejected"))
          throw new Error("Deletion cleanup failed");
      }),
    ];
    if (event.cron === "0 3 * * *") {
      operations.push(
        observeOperation("cron.retention", () =>
          pruneCvViewRetention(getDb(requireDbBinding(bindings.DB)), new Date(event.scheduledTime)),
        ),
      );
    }
    const results = await Promise.allSettled(operations);
    if (results.some((result) => result.status === "rejected"))
      throw new Error("Scheduled maintenance failed");
  },
} satisfies Pick<Required<ExportedHandler<ServerBindings>>, "fetch" | "scheduled">;

export default application;

type RequestHandler = (request: Request) => Response | Promise<Response>;

import { createRuntimeAccountHandler, resumePendingAccountDeletions } from "~/account/handler";
import { isActiveUser } from "~/auth/auth";
import { createRuntimeAuthHandler } from "~/auth/handler";
import { createRuntimeAvatarHandler } from "~/media/avatar/handler";
import { createRuntimeAvatarLifecycle } from "~/media/avatar/lifecycle";
import { createCorsPolicy, handleCors, withCors } from "~/platform/http/cors";
import { createDevAuthHandler, type DevAuthHandler } from "~/auth/dev-login";
import { parseServerEnv, requireDbBinding, type ServerBindings } from "~/platform/env";
import { createGraphQLHandler } from "~/graphql/handler";
import { createEventsHandler } from "~/analytics/events";
import { createLegalAcceptanceHandler } from "~/auth/legal-acceptance";
import { createRuntimeCompanyLogoHandler } from "~/media/company-logo";
import {
  createRuntimeCvImageHandler,
  createRuntimeCvImageLifecycle,
} from "~/media/cv-image/handler";
import { getDb } from "~/db/index";
import { createRuntimeCvViewHandler, pruneCvViewRetention, VIEW_ROUTE } from "~/analytics/cv-views";
import { observeOperation } from "~/platform/operation-logging";
import { resumeOrphanedOAuthState } from "~/oauth/connections";
import { createRuntimeMediaWriteService } from "~/media/write-service";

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

const runtimeByBindings = new WeakMap<ServerBindings, ReturnType<typeof createServer>>();

function getRuntime(bindings: ServerBindings) {
  const cached = runtimeByBindings.get(bindings);
  if (cached) {
    return cached;
  }
  requireDbBinding(bindings.DB);
  const server = createServer({
    allowedOrigins: parseServerEnv(bindings).WEB_ORIGINS,
    handleAccount: createRuntimeAccountHandler(bindings),
    handleAvatar: createRuntimeAvatarHandler(bindings),
    handleAuth: createRuntimeAuthHandler(bindings),
    handleCompanyLogo: createRuntimeCompanyLogoHandler(bindings),
    handleCvImage: createRuntimeCvImageHandler(bindings),
    handleCvView: createRuntimeCvViewHandler(bindings),
    handleDevAuth: createDevAuthHandler(bindings),
    handleEvents: createEventsHandler(bindings),
    handleGraphQL: createGraphQLHandler(bindings),
    handleLegalAcceptance: createLegalAcceptanceHandler(bindings),
  });
  runtimeByBindings.set(bindings, server);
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

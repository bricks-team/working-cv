type RequestHandler = (request: Request) => Response | Promise<Response>;

import { createRuntimeAccountHandler } from "./account";
import { getAuth } from "./auth";
import { createRuntimeAvatarHandler } from "./avatar";
import { createCorsPolicy, handleCors, withCors } from "./cors";
import { createDevAuthHandler, type DevAuthHandler } from "./dev-auth";
import { parseServerEnv, requireDbBinding, type ServerBindings } from "./env";
import { createGraphQLHandler } from "./graphql/handler";
import { createEventsHandler } from "./events";
import { createLegalAcceptanceHandler } from "./legal-acceptance";
import { createRuntimeCompanyLogoHandler } from "./company-logo";
import { createRuntimeCvImageHandler } from "./cv-image";
import { getDb } from "./db";
import { createRuntimeCvViewHandler, pruneCvViewRetention, VIEW_ROUTE } from "./cv-views";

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

function resolvePrimaryWebOrigin(allowedOrigins: string) {
  return allowedOrigins
    .split(",")
    .map((origin) => origin.trim())
    .find(Boolean);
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
      } else if (pathname === "/dashboard" && request.method === "GET") {
        const webOrigin = resolvePrimaryWebOrigin(allowedOrigins);
        response = webOrigin
          ? Response.redirect(new URL("/dashboard", webOrigin), 302)
          : new Response("Not Found", { status: 404 });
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
    handleAuth: async (request) => (await getAuth(bindings)).handler(request),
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
  scheduled(event: ScheduledController, bindings: ServerBindings): Promise<void> {
    return pruneCvViewRetention(
      getDb(requireDbBinding(bindings.DB)),
      new Date(event.scheduledTime),
    );
  },
} satisfies Pick<Required<ExportedHandler<ServerBindings>>, "fetch" | "scheduled">;

export default application;

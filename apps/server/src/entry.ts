import {
  getOAuthApi,
  OAuthProvider,
  type OAuthProviderOptions,
} from "@cloudflare/workers-oauth-provider";
import application from "./index";
import { createGuardedOAuthNamespace } from "./auth-storage";
import { isActiveUser } from "./auth";
import { readBoundedBytes, RequestBodyTooLargeError } from "./request-body";
import { checkRequestSecurity } from "./request-security";
import { mcpApiHandler } from "./mcp";
import { MCP_ROUTE, MCP_SCOPES } from "./oauth-permissions";
import { createOAuthAuthorizationHandler, OAUTH_AUTHORIZE_ROUTE } from "./oauth-authorization";
import type { ServerBindings } from "./env";

const oauthOptions = {
  allowPlainPKCE: false,
  apiHandler: mcpApiHandler,
  apiRoute: MCP_ROUTE,
  authorizeEndpoint: OAUTH_AUTHORIZE_ROUTE,
  clientIdMetadataDocumentEnabled: true,
  clientRegistrationEndpoint: "/oauth/register",
  defaultHandler: createOAuthAuthorizationHandler(application),
  scopesSupported: [...MCP_SCOPES],
  tokenEndpoint: "/oauth/token",
} satisfies OAuthProviderOptions<ServerBindings>;

const oauthProvider = new OAuthProvider<ServerBindings>(oauthOptions);
const guardedBindings = new WeakMap<ServerBindings, ServerBindings>();

export function getOAuthBindings(bindings: ServerBindings): ServerBindings {
  const cached = guardedBindings.get(bindings);
  if (cached) return cached;
  const guarded: ServerBindings = {
    ...bindings,
    OAUTH_KV: createGuardedOAuthNamespace(bindings, (userId) => isActiveUser(bindings, userId)),
    OAUTH_PROVIDER: undefined,
  };
  guarded.OAUTH_PROVIDER = getOAuthApi(oauthOptions, guarded);
  guardedBindings.set(bindings, guarded);
  guardedBindings.set(guarded, guarded);
  return guarded;
}

export default {
  async fetch(request: Request, bindings: ServerBindings, context: ExecutionContext) {
    const rejection = await checkRequestSecurity(request, bindings);
    if (rejection) return rejection;
    try {
      if (request.body) {
        const path = new URL(request.url).pathname;
        const limit = ["/api/cv-views", "/api/events", "/api/legal-acceptance"].includes(path)
          ? 4_096
          : 2_000_000;
        const body = await readBoundedBytes(request, limit);
        request = new Request(request, { body, method: request.method });
      }
    } catch (error) {
      return new Response(
        error instanceof RequestBodyTooLargeError ? "Payload Too Large" : "Bad Request",
        {
          status: error instanceof RequestBodyTooLargeError ? 413 : 400,
          headers: { "cache-control": "no-store" },
        },
      );
    }
    return oauthProvider.fetch(request, getOAuthBindings(bindings), context);
  },
  scheduled(event, bindings) {
    return application.scheduled(event, getOAuthBindings(bindings));
  },
} satisfies ExportedHandler<ServerBindings>;

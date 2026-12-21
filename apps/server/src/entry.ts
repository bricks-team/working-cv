import {
  getOAuthApi,
  OAuthProvider,
  type OAuthProviderOptions,
} from "@cloudflare/workers-oauth-provider";
import application from "./app";
import { createGuardedOAuthNamespace } from "~/oauth/storage";
import { isActiveUser } from "~/auth/auth";
import { readBoundedBytes, RequestBodyTooLargeError } from "~/platform/http/request-body";
import { checkRequestSecurity } from "~/platform/http/request-security";
import { mcpApiHandler } from "~/mcp/server";
import { MCP_ROUTE, MCP_SCOPES } from "~/oauth/permissions";
import { createOAuthAuthorizationHandler, OAUTH_AUTHORIZE_ROUTE } from "~/oauth/authorization";
import { parseServerEnv, type ServerBindings } from "~/platform/env";

function createOAuthOptions(bindings: ServerBindings) {
  return {
    resourceMetadata: {
      resource: new URL(MCP_ROUTE, parseServerEnv(bindings).BETTER_AUTH_URL).href,
    },
    apiHandler: mcpApiHandler,
    apiRoute: MCP_ROUTE,
    authorizeEndpoint: OAUTH_AUTHORIZE_ROUTE,
    clientIdMetadataDocumentEnabled: true,
    clientRegistrationEndpoint: "/oauth/register",
    defaultHandler: createOAuthAuthorizationHandler(application),
    scopesSupported: [...MCP_SCOPES],
    tokenEndpoint: "/oauth/token",
  } satisfies OAuthProviderOptions<ServerBindings>;
}

type OAuthContext = { bindings: ServerBindings; provider: OAuthProvider<ServerBindings> };
const oauthContexts = new WeakMap<ServerBindings, OAuthContext>();

function getOAuthContext(bindings: ServerBindings): OAuthContext {
  const cached = oauthContexts.get(bindings);
  if (cached) return cached;
  const guarded: ServerBindings = {
    ...bindings,
    OAUTH_KV: createGuardedOAuthNamespace(bindings, (userId) => isActiveUser(bindings, userId)),
    OAUTH_PROVIDER: undefined,
  };
  const options = createOAuthOptions(bindings);
  guarded.OAUTH_PROVIDER = getOAuthApi(options, guarded);
  const context = { bindings: guarded, provider: new OAuthProvider<ServerBindings>(options) };
  oauthContexts.set(bindings, context);
  oauthContexts.set(guarded, context);
  return context;
}

export function getOAuthBindings(bindings: ServerBindings): ServerBindings {
  return getOAuthContext(bindings).bindings;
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
    const oauth = getOAuthContext(bindings);
    return oauth.provider.fetch(request, oauth.bindings, context);
  },
  scheduled(event, bindings) {
    return application.scheduled(event, getOAuthBindings(bindings));
  },
} satisfies ExportedHandler<ServerBindings>;

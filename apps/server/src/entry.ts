import { OAuthProvider } from "@cloudflare/workers-oauth-provider";
import application from "./index";
import { mcpApiHandler, MCP_ROUTE, MCP_SCOPES } from "./mcp";
import { createOAuthAuthorizationHandler, OAUTH_AUTHORIZE_ROUTE } from "./oauth-authorization";
import type { ServerBindings } from "./env";

const oauthProvider = new OAuthProvider<ServerBindings>({
  allowPlainPKCE: false,
  apiHandler: mcpApiHandler,
  apiRoute: MCP_ROUTE,
  authorizeEndpoint: OAUTH_AUTHORIZE_ROUTE,
  clientIdMetadataDocumentEnabled: true,
  clientRegistrationEndpoint: "/oauth/register",
  defaultHandler: createOAuthAuthorizationHandler(application),
  scopesSupported: [...MCP_SCOPES],
  tokenEndpoint: "/oauth/token",
});

export default {
  fetch(request: Request, bindings: ServerBindings, context: ExecutionContext) {
    return oauthProvider.fetch(request, bindings, context);
  },
  scheduled(event, bindings) {
    return application.scheduled(event, bindings);
  },
} satisfies ExportedHandler<ServerBindings>;

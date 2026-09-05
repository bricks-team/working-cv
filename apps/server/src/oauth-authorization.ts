import {
  AuthorizationError,
  type AuthRequest,
  type OAuthHelpers,
} from "@cloudflare/workers-oauth-provider";
import { getAuth } from "./auth";
import { parseServerEnv, type ServerBindings } from "./env";
import { MCP_SCOPES } from "./mcp";

export const OAUTH_AUTHORIZE_ROUTE = "/oauth/authorize";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function html(body: string, status = 200) {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Authorize working.cv</title><style>body{background:#f5f5f3;color:#191918;font:16px/1.5 system-ui;margin:0}main{background:white;border:1px solid #ddd;border-radius:16px;box-shadow:0 12px 40px #0001;margin:12vh auto;max-width:30rem;padding:2rem}h1{font-size:1.5rem}button{border:0;border-radius:10px;cursor:pointer;font:inherit;padding:.75rem 1rem}.approve{background:#191918;color:white}.deny{background:#eee;color:#191918}form{display:flex;gap:.75rem;margin-top:1.5rem}code{font-size:.875rem}</style></head><body><main>${body}</main></body></html>`,
    {
      headers: {
        "cache-control": "private, no-store",
        "content-security-policy":
          "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'",
        "content-type": "text/html; charset=utf-8",
        "x-content-type-options": "nosniff",
      },
      status,
    },
  );
}

function authorizationErrorResponse(error: AuthorizationError) {
  if (!error.redirectUri)
    return html(`<h1>Authorization failed</h1><p>${escapeHtml(error.description)}</p>`, 400);
  const redirect = new URL(error.redirectUri);
  redirect.searchParams.set("error", error.code);
  redirect.searchParams.set("error_description", error.description);
  if (error.state) redirect.searchParams.set("state", error.state);
  if (error.issuer) redirect.searchParams.set("iss", error.issuer);
  return Response.redirect(redirect, 302);
}

function denyAuthorization(request: AuthRequest) {
  const redirect = new URL(request.redirectUri);
  redirect.searchParams.set("error", "access_denied");
  redirect.searchParams.set("error_description", "The user denied the authorization request");
  if (request.state) redirect.searchParams.set("state", request.state);
  if (request.issuer) redirect.searchParams.set("iss", request.issuer);
  return Response.redirect(redirect, 302);
}

export function createOAuthAuthorizationHandler(
  application: Pick<Required<ExportedHandler<ServerBindings>>, "fetch">,
): Pick<Required<ExportedHandler<ServerBindings>>, "fetch"> {
  return {
    async fetch(request, bindings, context) {
      const url = new URL(request.url);
      if (url.pathname !== OAUTH_AUTHORIZE_ROUTE) {
        return application.fetch(request, bindings, context);
      }
      if (request.method !== "GET" && request.method !== "POST") {
        return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, POST" } });
      }

      const oauth = bindings.OAUTH_PROVIDER as OAuthHelpers | undefined;
      if (!oauth) return new Response("OAuth is unavailable", { status: 503 });

      let oauthRequest: AuthRequest;
      try {
        oauthRequest = await oauth.parseAuthRequest(request);
      } catch (error) {
        if (error instanceof AuthorizationError) return authorizationErrorResponse(error);
        throw error;
      }

      const session = await (await getAuth(bindings)).api.getSession({ headers: request.headers });
      if (!session) {
        const webOrigin = parseServerEnv(bindings).WEB_ORIGINS.split(",")[0]?.trim();
        if (!webOrigin) return new Response("Authentication is unavailable", { status: 503 });
        const login = new URL("/login", webOrigin);
        login.searchParams.set("callbackUrl", url.toString());
        return Response.redirect(login, 302);
      }

      const client = await oauth.lookupClient(oauthRequest.clientId);
      if (!client) return html("<h1>Unknown OAuth client</h1>", 400);

      if (request.method === "GET") {
        const clientName = escapeHtml(client.clientName ?? oauthRequest.clientId);
        return html(
          `<h1>Allow ${clientName} to access working.cv?</h1><p>The application will be able to read and update your CV, including its username, public visibility, and share link.</p><p>Signed in as <strong>${escapeHtml(session.user.email)}</strong></p><form method="post"><button class="approve" name="decision" value="approve">Allow access</button><button class="deny" name="decision" value="deny">Deny</button></form>`,
        );
      }

      if (request.headers.get("origin") !== url.origin) {
        return new Response("Forbidden", { status: 403 });
      }
      const decision = (await request.formData()).get("decision");
      if (decision !== "approve") return denyAuthorization(oauthRequest);

      const requestedScopes = oauthRequest.scope.filter((scope) =>
        MCP_SCOPES.includes(scope as (typeof MCP_SCOPES)[number]),
      );
      const { redirectTo } = await oauth.completeAuthorization({
        metadata: { clientName: client.clientName ?? oauthRequest.clientId },
        props: { scopes: requestedScopes, userId: session.user.id },
        request: oauthRequest,
        scope: requestedScopes,
        userId: session.user.id,
      });
      return Response.redirect(redirectTo, 302);
    },
  };
}

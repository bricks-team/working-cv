import {
  AuthorizationError,
  type AuthRequest,
  type OAuthHelpers,
} from "@cloudflare/workers-oauth-provider";
import { getActiveSession } from "./auth";
import { parseServerEnv, type ServerBindings } from "./env";
import { resolveRequestLocale } from "./language-preference";
import { hasLegalAcceptance } from "./legal-acceptance";
import { MCP_EDIT_SCOPE, MCP_READ_SCOPE, MCP_SCOPES } from "./oauth-permissions";
import { renderOAuthConsentPage, renderOAuthErrorPage } from "./oauth-consent-page";

export const OAUTH_AUTHORIZE_ROUTE = "/oauth/authorize";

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
        if (!(error instanceof AuthorizationError)) throw error;
        if (error.redirectUri) {
          const redirect = new URL(error.redirectUri);
          redirect.searchParams.set("error", error.code);
          redirect.searchParams.set("error_description", error.description);
          if (error.state) redirect.searchParams.set("state", error.state);
          if (error.issuer) redirect.searchParams.set("iss", error.issuer);
          return Response.redirect(redirect, 302);
        }
        const session = request.headers.has("cookie")
          ? await getActiveSession(bindings, request.headers).catch(() => null)
          : null;
        return renderOAuthErrorPage(
          resolveRequestLocale(request.headers, session?.user.preferredLocale),
          "invalidRequest",
        );
      }

      const session = await getActiveSession(bindings, request.headers);
      if (!session) {
        const webOrigin = parseServerEnv(bindings).WEB_ORIGINS.split(",")[0]?.trim();
        if (!webOrigin) return new Response("Authentication is unavailable", { status: 503 });
        const login = new URL("/login", webOrigin);
        login.searchParams.set("callbackUrl", url.toString());
        return Response.redirect(login, 302);
      }

      if (!(await hasLegalAcceptance(bindings, session.user.id))) {
        const webOrigin = parseServerEnv(bindings).WEB_ORIGINS.split(",")[0]?.trim();
        if (!webOrigin) return new Response("Authentication is unavailable", { status: 503 });
        const onboarding = new URL("/onboarding", webOrigin);
        onboarding.searchParams.set("callbackUrl", url.toString());
        return Response.redirect(onboarding, 302);
      }

      const client = await oauth.lookupClient(oauthRequest.clientId);
      const locale = resolveRequestLocale(request.headers, session.user.preferredLocale);
      if (!client) return renderOAuthErrorPage(locale, "unknownClient");
      const requestedScopes = (
        oauthRequest.scope.length === 0 ? [MCP_READ_SCOPE, MCP_EDIT_SCOPE] : oauthRequest.scope
      ).filter((scope) => MCP_SCOPES.includes(scope as (typeof MCP_SCOPES)[number]));

      if (request.method === "GET") {
        return renderOAuthConsentPage({
          clientName: client.clientName ?? oauthRequest.clientId,
          email: session.user.email,
          locale,
          scopes: requestedScopes,
          redirectOrigin: new URL(oauthRequest.redirectUri).origin,
        });
      }

      if (request.headers.get("origin") !== url.origin) {
        return new Response("Forbidden", { status: 403 });
      }
      const form = await request.formData();
      if (form.get("decision") !== "approve") return denyAuthorization(oauthRequest);
      const selectedScopes = form.getAll("scope");
      const approvedScopes = requestedScopes.filter(
        (scope) =>
          scope === MCP_READ_SCOPE || scope === MCP_EDIT_SCOPE || selectedScopes.includes(scope),
      );
      if (approvedScopes.length === 0) {
        return renderOAuthErrorPage(locale, "noPermissions");
      }

      const { redirectTo } = await oauth.completeAuthorization({
        metadata: { clientName: client.clientName ?? oauthRequest.clientId },
        props: { userId: session.user.id },
        request: oauthRequest,
        scope: approvedScopes,
        userId: session.user.id,
      });
      return Response.redirect(redirectTo, 302);
    },
  };
}

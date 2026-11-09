import { describe, expect, it } from "vitest";
import { renderOAuthConsentPage } from "./oauth-consent-page";

describe("renderOAuthConsentPage", () => {
  it("renders the working.cv brand and requested MCP permissions", async () => {
    const response = renderOAuthConsentPage({
      redirectOrigin: "http://localhost:1455",
      clientName: "Universal MCP client",
      email: "alex@example.com",
      scopes: ["working-cv:read", "working-cv:edit"],
    });
    const body = await response.text();

    expect(response.headers.get("content-security-policy")).toContain(
      "img-src https://www.working.cv",
    );
    expect(response.headers.get("content-security-policy")).toContain(
      "form-action 'self' http://localhost:1455",
    );
    expect(body).toContain('alt="working.cv"');
    expect(body).toContain('src="https://www.working.cv/working-cv-wordmark.svg"');
    expect(body.match(/<path d="M5 12l5 5l10 -10"\/>/g)).toHaveLength(2);
    expect(body).not.toContain("✓");
    expect(body).toContain("Connect Universal MCP client?");
    expect(body).toContain("Read your working.cv data");
    expect(body).toContain("Edit your private CV");
    expect(body).toContain("alex@example.com");
  });

  it("only shows granted scopes and escapes account data", async () => {
    const response = renderOAuthConsentPage({
      redirectOrigin: "http://localhost:1455",
      clientName: '<script>alert("client")</script>',
      email: "alex&team@example.com",
      scopes: ["working-cv:read"],
    });
    const body = await response.text();

    expect(body).toContain("&lt;script&gt;alert(&quot;client&quot;)&lt;/script&gt;");
    expect(body).toContain("alex&amp;team@example.com");
    expect(body).toContain("Read your working.cv data");
    expect(body).not.toContain("Edit your private CV");
    expect(body).not.toContain('<script>alert("client")</script>');
  });
  it("renders separately selectable privileged scopes without preselecting them", async () => {
    const response = renderOAuthConsentPage({
      redirectOrigin: "http://localhost:1455",
      clientName: "Codex",
      email: "user@example.com",
      scopes: [
        "working-cv:read",
        "working-cv:edit",
        "working-cv:publish",
        "working-cv:media-delete",
        "working-cv:account-delete",
      ],
    });
    const body = await response.text();
    for (const scope of [
      "working-cv:publish",
      "working-cv:media-delete",
      "working-cv:account-delete",
    ]) {
      expect(body).toContain(`<input type="checkbox" name="scope" value="${scope}">`);
    }
    expect(body).not.toContain("checked");
  });
});

vi.mock("cloudflare:workers", () => ({ WorkerEntrypoint: function WorkerEntrypoint() {} }));
vi.mock("./auth", () => ({ getActiveSession: vi.fn() }));
vi.mock("./legal-acceptance", () => ({ hasLegalAcceptance: vi.fn() }));
vi.mock("./env", () => ({ parseServerEnv: () => ({ WEB_ORIGINS: "https://working.example" }) }));

import { getActiveSession } from "./auth";
import { hasLegalAcceptance } from "./legal-acceptance";
import { createOAuthAuthorizationHandler } from "./oauth-authorization";
import { createTestOAuth } from "./testing/test-oauth";
import { vi } from "vitest";

describe("OAuth authorization requirements", () => {
  it.each(["login", "onboarding"])(
    "redirects to %s and preserves the authorization request",
    async (destination) => {
      const oauth = createTestOAuth();
      const url = "https://api.example/oauth/authorize?client_id=codex&state=abc";
      oauth.parseAuthRequest.mockResolvedValue({
        clientId: "codex",
        scope: [],
        redirectUri: "http://localhost:1455/callback",
      } as never);
      vi.mocked(getActiveSession).mockResolvedValue(
        destination === "login" ? null : ({ user: { id: "user" } } as never),
      );
      vi.mocked(hasLegalAcceptance).mockResolvedValue(false);
      const handler = createOAuthAuthorizationHandler({ fetch: vi.fn() });
      const response = await handler.fetch(
        new Request(url) as Request<unknown, IncomingRequestCfProperties>,
        { OAUTH_PROVIDER: oauth },
        {} as ExecutionContext,
      );
      const redirect = new URL(response.headers.get("location") ?? "");
      expect(redirect.pathname).toBe(`/${destination}`);
      expect(redirect.searchParams.get("callbackUrl")).toBe(url);
      expect(oauth.completeAuthorization).not.toHaveBeenCalled();
    },
  );

  it.each([["working-cv:read"], []])(
    "completes approval after current legal acceptance with scopes %j",
    async (...scope) => {
      const oauth = createTestOAuth();
      oauth.parseAuthRequest.mockResolvedValue({
        clientId: "codex",
        scope,
        redirectUri: "http://localhost:1455/callback",
      } as never);
      oauth.lookupClient.mockResolvedValue({ clientName: "Codex" } as never);
      oauth.completeAuthorization.mockResolvedValue({
        redirectTo: "http://localhost:1455/callback?code=123",
      } as never);
      vi.mocked(getActiveSession).mockResolvedValue({
        user: { id: "user", email: "user@example.com" },
      } as never);
      vi.mocked(hasLegalAcceptance).mockResolvedValue(true);
      const handler = createOAuthAuthorizationHandler({ fetch: vi.fn() });
      const response = await handler.fetch(
        new Request("https://api.example/oauth/authorize?client_id=codex", {
          method: "POST",
          headers: { origin: "https://api.example" },
          body: new URLSearchParams({ decision: "approve" }),
        }) as Request<unknown, IncomingRequestCfProperties>,
        { OAUTH_PROVIDER: oauth },
        {} as ExecutionContext,
      );
      expect(response.headers.get("location")).toBe("http://localhost:1455/callback?code=123");
      expect(oauth.completeAuthorization).toHaveBeenCalledWith(
        expect.objectContaining({
          scope: scope.length === 0 ? ["working-cv:read", "working-cv:edit"] : scope,
        }),
      );
    },
  );
  it.each([
    { selected: [], expected: ["working-cv:read", "working-cv:edit"] },
    {
      selected: ["working-cv:publish"],
      expected: ["working-cv:read", "working-cv:edit", "working-cv:publish"],
    },
    {
      selected: ["working-cv:media-delete", "working-cv:account-delete"],
      expected: [
        "working-cv:read",
        "working-cv:edit",
        "working-cv:media-delete",
        "working-cv:account-delete",
      ],
    },
    {
      selected: ["working-cv:account-delete", "unrequested"],
      expected: ["working-cv:read", "working-cv:edit", "working-cv:account-delete"],
    },
  ])(
    "grants only the requested default and explicitly selected scopes: $selected",
    async ({ selected, expected }) => {
      const oauth = createTestOAuth();
      oauth.parseAuthRequest.mockResolvedValue({
        clientId: "codex",
        scope: [
          "working-cv:read",
          "working-cv:edit",
          "working-cv:publish",
          "working-cv:media-delete",
          "working-cv:account-delete",
        ],
        redirectUri: "http://localhost:1455/callback",
      } as never);
      oauth.lookupClient.mockResolvedValue({ clientName: "Codex" } as never);
      oauth.completeAuthorization.mockResolvedValue({
        redirectTo: "http://localhost:1455/callback?code=123",
      } as never);
      vi.mocked(getActiveSession).mockResolvedValue({
        user: { id: "user", email: "user@example.com" },
      } as never);
      vi.mocked(hasLegalAcceptance).mockResolvedValue(true);
      const body = new URLSearchParams({ decision: "approve" });
      for (const scope of selected) body.append("scope", scope);
      const response = await createOAuthAuthorizationHandler({ fetch: vi.fn() }).fetch(
        new Request("https://api.example/oauth/authorize?client_id=codex", {
          method: "POST",
          headers: { origin: "https://api.example" },
          body,
        }) as Request<unknown, IncomingRequestCfProperties>,
        { OAUTH_PROVIDER: oauth },
        {} as ExecutionContext,
      );
      expect(response.status).toBe(302);
      expect(oauth.completeAuthorization).toHaveBeenCalledWith(
        expect.objectContaining({ scope: expected }),
      );
    },
  );

  it("does not grant a selected scope that the client did not request", async () => {
    const oauth = createTestOAuth();
    oauth.parseAuthRequest.mockResolvedValue({
      clientId: "codex",
      scope: ["working-cv:read"],
      redirectUri: "http://localhost:1455/callback",
    } as never);
    oauth.lookupClient.mockResolvedValue({ clientName: "Codex" } as never);
    oauth.completeAuthorization.mockResolvedValue({
      redirectTo: "http://localhost:1455/callback?code=123",
    } as never);
    vi.mocked(getActiveSession).mockResolvedValue({
      user: { id: "user", email: "user@example.com" },
    } as never);
    vi.mocked(hasLegalAcceptance).mockResolvedValue(true);
    const response = await createOAuthAuthorizationHandler({ fetch: vi.fn() }).fetch(
      new Request("https://api.example/oauth/authorize?client_id=codex", {
        method: "POST",
        headers: { origin: "https://api.example" },
        body: new URLSearchParams({ decision: "approve", scope: "working-cv:account-delete" }),
      }) as Request<unknown, IncomingRequestCfProperties>,
      { OAUTH_PROVIDER: oauth },
      {} as ExecutionContext,
    );
    expect(response.status).toBe(302);
    expect(oauth.completeAuthorization).toHaveBeenCalledWith(
      expect.objectContaining({ scope: ["working-cv:read"] }),
    );
  });
});

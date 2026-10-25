import { describe, expect, it, vi } from "vitest";
import worker, { getOAuthBindings } from "./entry";
import { createTestKv } from "./testing/test-kv";

vi.mock("cloudflare:workers", () => ({ WorkerEntrypoint: function WorkerEntrypoint() {} }));

vi.mock("./index", () => ({
  default: { fetch: () => new Response("Not Found", { status: 404 }) },
}));
vi.mock("./mcp", () => ({ mcpApiHandler: { fetch: () => new Response("MCP") } }));

function bindingsFor(origin: string) {
  return {
    OAUTH_KV: createTestKv(),
    API_RATE_LIMITER: { limit: vi.fn(async () => ({ success: true })) },
    BETTER_AUTH_SECRET: "test-secret-at-least-thirty-two-characters",
    BETTER_AUTH_URL: origin,
    WEB_ORIGINS: "https://example.test",
    CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
    CV_DOCUMENT_KEY_V1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  };
}

function createExecutionContext(): ExecutionContext {
  return {
    waitUntil: vi.fn(),
    passThroughOnException: vi.fn(),
    props: {},
    exports: {},
    abort: vi.fn(),
    mapVirtualHost: () => {
      throw new Error("Virtual hosts are unavailable in this test");
    },
    get tracing(): never {
      throw new Error("Tracing is unavailable in this test");
    },
  };
}

describe("OAuth resource binding", () => {
  it.each(["https://api.example.test", "http://localhost:8787"])(
    "advertises the configured MCP audience for %s",
    async (origin) => {
      const bindings = bindingsFor(origin);
      const response = await worker.fetch(
        new Request(`${origin}/.well-known/oauth-protected-resource/mcp`, {
          headers: { "cf-connecting-ip": "192.0.2.1" },
        }),
        bindings,
        createExecutionContext(),
      );
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ resource: `${origin}/mcp` });
      const unauthenticated = await worker.fetch(
        new Request(`${origin}/mcp`, { headers: { "cf-connecting-ip": "192.0.2.1" } }),
        bindings,
        createExecutionContext(),
      );
      expect(unauthenticated.status).toBe(401);
      expect(unauthenticated.headers.get("www-authenticate")).toContain(
        `${origin}/.well-known/oauth-protected-resource/mcp`,
      );
    },
  );

  it("requires S256 and rejects authorization for another resource", async () => {
    const origin = "https://api.example.test";
    const oauth = getOAuthBindings(bindingsFor(origin)).OAUTH_PROVIDER;
    if (!oauth) throw new Error("Missing OAuth helpers");
    const client = {
      clientId: "test-client",
      clientName: "Test client",
      redirectUris: ["https://client.example.test/callback"],
      tokenEndpointAuthMethod: "none",
    };
    vi.spyOn(oauth, "lookupClient").mockResolvedValue(client);
    const url = new URL(`${origin}/oauth/authorize`);
    url.search = new URLSearchParams({
      client_id: client.clientId,
      redirect_uri: "https://client.example.test/callback",
      response_type: "code",
      code_challenge: "a".repeat(43),
      code_challenge_method: "S256",
      scope: "working-cv:read",
      resource: `${origin}/mcp`,
    }).toString();
    await expect(oauth.parseAuthRequest(new Request(url))).resolves.toMatchObject({
      resource: `${origin}/mcp`,
    });
    url.searchParams.set("code_challenge_method", "plain");
    await expect(oauth.parseAuthRequest(new Request(url))).rejects.toThrow(
      "The plain PKCE method is not allowed. Use S256 instead.",
    );
    url.searchParams.set("code_challenge_method", "S256");
    url.searchParams.set("resource", "https://other.example.test/mcp");
    await expect(oauth.parseAuthRequest(new Request(url))).rejects.toThrow(
      "The resource parameter must name exactly one configured protected resource",
    );
  });
});

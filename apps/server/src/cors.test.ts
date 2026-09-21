import { describe, expect, it, vi } from "vitest";
import { createServer } from "./index";

function createTestServer() {
  const handleAccount = vi.fn(() => new Response("account"));
  const handleAuth = vi.fn(() => new Response("auth", { status: 201 }));
  const handleAvatar = vi.fn(() => new Response("avatar"));
  const handleCompanyLogo = vi.fn(() => new Response("company-logo"));
  const handleCvImage = vi.fn(() => new Response("cv-image"));
  const handleCvView = vi.fn(() => new Response(null, { status: 204 }));
  const handleDevAuth = vi.fn(() => new Response("dev-auth", { status: 202 }));
  const handleEvents = vi.fn(() => new Response(null, { status: 204 }));
  const handleGraphQL = vi.fn(() => new Response("graphql"));
  const handleLegalAcceptance = vi.fn(() => new Response(null, { status: 204 }));
  return {
    handleAuth,
    handleAvatar,
    handleDevAuth,
    handleGraphQL,
    server: createServer({
      allowedOrigins: "https://www.working.cv, http://localhost:3000",
      handleAccount,
      handleAuth,
      handleAvatar,
      handleCompanyLogo,
      handleCvImage,
      handleCvView,
      handleDevAuth,
      handleEvents,
      handleGraphQL,
      handleLegalAcceptance,
    }),
  };
}

describe("server CORS boundary", () => {
  it("allows a configured origin with credentials", async () => {
    const { server } = createTestServer();
    const response = await server.fetch(
      new Request("https://server.test/api/graphql", {
        headers: { origin: "http://localhost:3000" },
        method: "POST",
      }),
    );

    expect(response.headers.get("access-control-allow-origin")).toBe("http://localhost:3000");
    expect(response.headers.get("access-control-allow-credentials")).toBe("true");
    expect(response.headers.get("vary")).toContain("Origin");
  });

  it("does not grant CORS access to an unconfigured origin", async () => {
    const { server, handleGraphQL } = createTestServer();
    handleGraphQL.mockReturnValue(
      new Response("graphql", {
        headers: {
          "access-control-allow-origin": "https://evil.example",
          "access-control-allow-credentials": "true",
        },
      }),
    );
    const response = await server.fetch(
      new Request("https://server.test/api/graphql", {
        headers: { origin: "https://evil.example" },
        method: "POST",
      }),
    );

    expect(response.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("preserves a public asset handler's origin policy", async () => {
    const { handleAvatar, server } = createTestServer();
    handleAvatar.mockReturnValue(
      new Response("avatar", { headers: { "access-control-allow-origin": "*" } }),
    );

    const response = await server.fetch(
      new Request("https://server.test/avatars/user-1", {
        headers: { origin: "http://localhost:3000" },
      }),
    );

    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(response.headers.get("access-control-allow-credentials")).toBeNull();
  });

  it("answers configured preflight requests without invoking an application handler", async () => {
    const { handleGraphQL, server } = createTestServer();
    const response = await server.fetch(
      new Request("https://server.test/api/graphql", {
        headers: {
          "access-control-request-headers": "content-type",
          "access-control-request-method": "POST",
          origin: "http://localhost:3000",
        },
        method: "OPTIONS",
      }),
    );

    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-methods")).toContain("POST");
    expect(response.headers.get("access-control-allow-headers")).toContain("content-type");
    expect(handleGraphQL).not.toHaveBeenCalled();
  });
});

import { describe, expect, it, vi } from "vitest";
import { createServer } from "./index";

function createTestServer(allowedOrigins?: string) {
  const handleAccount = vi.fn(() => new Response("account", { status: 203 }));
  const handleAvatar = vi.fn(() => new Response("avatar", { status: 203 }));
  const handleAuth = vi.fn(() => new Response("auth", { status: 201 }));
  const handleCompanyLogo = vi.fn(() => new Response("company-logo", { status: 203 }));
  const handleCvImage = vi.fn(() => new Response("cv-image", { status: 203 }));
  const handleCvView = vi.fn(() => new Response(null, { status: 204 }));
  const handleDevAuth = vi.fn(() => new Response("dev-auth", { status: 202 }));
  const handleGraphQL = vi.fn(() => new Response("graphql"));
  const handleEvents = vi.fn(() => new Response(null, { status: 204 }));
  const handleLegalAcceptance = vi.fn(() => new Response(null, { status: 204 }));
  return {
    handleAccount,
    handleAvatar,
    handleAuth,
    handleCompanyLogo,
    handleDevAuth,
    handleCvImage,
    handleCvView,
    handleGraphQL,
    handleEvents,
    handleLegalAcceptance,
    server: createServer({
      allowedOrigins,
      handleAccount,
      handleAuth,
      handleAvatar,
      handleCompanyLogo,
      handleCvImage,
      handleCvView,
      handleDevAuth,
      handleGraphQL,
      handleEvents,
      handleLegalAcceptance,
    }),
  };
}

describe("server router", () => {
  it("reports health", async () => {
    const { server } = createTestServer();
    const response = await server.fetch(new Request("https://server.test/health"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: "ok" });
  });

  it("keeps health independent from application handlers", async () => {
    const { handleAuth, handleGraphQL, server } = createTestServer();
    await server.fetch(new Request("https://server.test/health"));

    expect(handleAuth).not.toHaveBeenCalled();
    expect(handleGraphQL).not.toHaveBeenCalled();
  });

  it("delegates auth requests", async () => {
    const { handleAuth, server } = createTestServer();
    const request = new Request("https://server.test/api/auth/session");
    const response = await server.fetch(request);

    expect(response.status).toBe(201);
    expect(handleAuth).toHaveBeenCalledWith(request);
  });

  it("delegates development auth requests", async () => {
    const { handleDevAuth, server } = createTestServer();
    const request = new Request("https://server.test/api/dev/login", { method: "POST" });
    const response = await server.fetch(request);

    expect(response.status).toBe(202);
    expect(handleDevAuth).toHaveBeenCalledWith(request);
  });

  it("delegates GraphQL requests", async () => {
    const { handleGraphQL, server } = createTestServer();
    const request = new Request("https://server.test/api/graphql", {
      method: "POST",
    });
    const response = await server.fetch(request);

    expect(response.status).toBe(200);
    expect(handleGraphQL).toHaveBeenCalledWith(request);
  });

  it("delegates product events", async () => {
    const { handleEvents, server } = createTestServer();
    const request = new Request("https://server.test/api/events", { method: "POST" });
    const response = await server.fetch(request);

    expect(response.status).toBe(204);
    expect(handleEvents).toHaveBeenCalledWith(request);
  });

  it("delegates legal acceptance requests", async () => {
    const { handleLegalAcceptance, server } = createTestServer();
    const request = new Request("https://server.test/api/legal-acceptance", { method: "POST" });
    const response = await server.fetch(request);

    expect(response.status).toBe(204);
    expect(handleLegalAcceptance).toHaveBeenCalledWith(request);
  });

  it("delegates avatar upload and public image requests", async () => {
    const { handleAvatar, server } = createTestServer();
    const upload = new Request("https://server.test/api/avatar", { method: "PUT" });
    const image = new Request("https://server.test/avatars/user-1");

    expect((await server.fetch(upload)).status).toBe(203);
    expect((await server.fetch(image)).status).toBe(203);
    expect(handleAvatar).toHaveBeenNthCalledWith(1, upload);
    expect(handleAvatar).toHaveBeenNthCalledWith(2, image);
  });

  it("delegates public company logo requests", async () => {
    const { handleCompanyLogo, server } = createTestServer();
    const request = new Request("https://server.test/company-logos/figma.svg");

    expect((await server.fetch(request)).status).toBe(203);
    expect(handleCompanyLogo).toHaveBeenCalledWith(request);
  });

  it("delegates account deletion and export requests", async () => {
    const { handleAccount, server } = createTestServer();
    const deletion = new Request("https://server.test/api/account", { method: "DELETE" });
    const dataExport = new Request("https://server.test/api/account/export");

    expect((await server.fetch(deletion)).status).toBe(203);
    expect((await server.fetch(dataExport)).status).toBe(203);
    expect(handleAccount).toHaveBeenNthCalledWith(1, deletion);
    expect(handleAccount).toHaveBeenNthCalledWith(2, dataExport);
  });

  it("redirects dashboard fallbacks to the primary web origin", async () => {
    const { server } = createTestServer("https://www.working.cv, http://localhost:3000");
    const response = await server.fetch(new Request("https://api.working.cv/dashboard"));

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://www.working.cv/dashboard");
  });

  it("rejects unknown routes", async () => {
    const { server } = createTestServer();
    const response = await server.fetch(new Request("https://server.test/missing"));

    expect(response.status).toBe(404);
  });
});

import { describe, expect, it, vi } from "vitest";
import { createAccountHandler, type AccountExport } from "./account";

function createExport(): AccountExport {
  return {
    account: {
      createdAt: new Date(0),
      email: "owner@example.com",
      emailVerified: true,
      image: null,
      name: "Owner",
      preferredLocale: "auto",
      updatedAt: new Date(0),
      username: "owner",
    },
    authProviders: [
      { accountId: "google-1", createdAt: new Date(0), providerId: "google", scope: "openid" },
    ],
    cvDocument: { payload: { positions: [] } },
    exportedAt: new Date(0).toISOString(),
    format: "working-cv-account-export",
    legalAcceptances: [],
    publicCv: null,
    version: 1,
  };
}

function createDependencies() {
  return {
    deleteUserData: vi.fn().mockResolvedValue(undefined),
    getSession: vi.fn().mockResolvedValue({ user: { id: "user-1" } }),
    isAllowedOrigin: vi.fn().mockReturnValue(true),
    loadAccountExport: vi.fn().mockResolvedValue(createExport()),
    revokeSessions: vi.fn().mockResolvedValue(null),
  };
}

function deleteRequest(origin = "https://www.working.cv") {
  return new Request("https://api.working.cv/api/account", {
    headers: { origin },
    method: "DELETE",
  });
}

describe("account export", () => {
  it("requires authentication", async () => {
    const dependencies = createDependencies();
    dependencies.getSession.mockResolvedValue(null);
    const handler = createAccountHandler(dependencies);

    const response = await handler(new Request("https://api.working.cv/api/account/export"));

    expect(response.status).toBe(401);
    expect(dependencies.loadAccountExport).not.toHaveBeenCalled();
  });

  it("returns the authenticated owner data as a private attachment", async () => {
    const dependencies = createDependencies();
    const handler = createAccountHandler(dependencies);

    const response = await handler(new Request("https://api.working.cv/api/account/export"));

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="working-cv-account-export.json"',
    );
    expect(dependencies.loadAccountExport).toHaveBeenCalledWith("user-1");
    const body = (await response.json()) as AccountExport;
    expect(body.account.email).toBe("owner@example.com");
    expect(body.cvDocument?.payload).toEqual({ positions: [] });
  });

  it("never exposes stored OAuth tokens or internal record identifiers", async () => {
    const dependencies = createDependencies();
    const handler = createAccountHandler(dependencies);

    const response = await handler(new Request("https://api.working.cv/api/account/export"));
    const text = await response.text();

    expect(text).not.toMatch(/accessToken|refreshToken|idToken/);
    const body = JSON.parse(text) as AccountExport;
    expect(body.account).not.toHaveProperty("id");
    expect(body.cvDocument).not.toHaveProperty("version");
  });

  it("rejects non-GET export requests", async () => {
    const handler = createAccountHandler(createDependencies());

    const response = await handler(
      new Request("https://api.working.cv/api/account/export", { method: "POST" }),
    );

    expect(response.status).toBe(405);
  });

  it("reports a missing account", async () => {
    const dependencies = createDependencies();
    dependencies.loadAccountExport.mockResolvedValue(null);
    const handler = createAccountHandler(dependencies);

    const response = await handler(new Request("https://api.working.cv/api/account/export"));

    expect(response.status).toBe(404);
  });
});

describe("account deletion", () => {
  it("requires authentication", async () => {
    const dependencies = createDependencies();
    dependencies.getSession.mockResolvedValue(null);
    const handler = createAccountHandler(dependencies);

    const response = await handler(deleteRequest());

    expect(response.status).toBe(401);
    expect(dependencies.deleteUserData).not.toHaveBeenCalled();
  });

  it("rejects requests from untrusted origins", async () => {
    const dependencies = createDependencies();
    dependencies.isAllowedOrigin.mockReturnValue(false);
    const handler = createAccountHandler(dependencies);

    const response = await handler(deleteRequest("https://attacker.test"));

    expect(response.status).toBe(403);
    expect(dependencies.deleteUserData).not.toHaveBeenCalled();
    expect(dependencies.revokeSessions).not.toHaveBeenCalled();
  });

  it("revokes sessions before removing owner data", async () => {
    const dependencies = createDependencies();
    const order: string[] = [];
    dependencies.revokeSessions.mockImplementation(async () => {
      order.push("revoke");
      return null;
    });
    dependencies.deleteUserData.mockImplementation(async () => {
      order.push("delete");
    });
    const handler = createAccountHandler(dependencies);

    const response = await handler(deleteRequest());

    expect(response.status).toBe(204);
    expect(order).toEqual(["revoke", "delete"]);
    expect(dependencies.deleteUserData).toHaveBeenCalledWith("user-1");
  });

  it("forwards session cookie clearing headers", async () => {
    const dependencies = createDependencies();
    const revoked = new Headers();
    revoked.append("set-cookie", "working-cv.session_token=; Max-Age=0; Path=/");
    dependencies.revokeSessions.mockResolvedValue(revoked);
    const handler = createAccountHandler(dependencies);

    const response = await handler(deleteRequest());

    expect(response.status).toBe(204);
    expect(response.headers.getSetCookie()).toContain(
      "working-cv.session_token=; Max-Age=0; Path=/",
    );
  });

  it("rejects non-DELETE account requests", async () => {
    const handler = createAccountHandler(createDependencies());

    const response = await handler(new Request("https://api.working.cv/api/account"));

    expect(response.status).toBe(405);
  });

  it("rejects unknown account subroutes", async () => {
    const handler = createAccountHandler(createDependencies());

    const response = await handler(new Request("https://api.working.cv/api/account/unknown"));

    expect(response.status).toBe(404);
  });
});

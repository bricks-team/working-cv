import { describe, expect, it, vi } from "vitest";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import {
  createAccountDeletionService,
  createAccountHandler,
  type AccountExport,
  type AccountExportSnapshot,
} from "./account";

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
    cvDocument: { payload: createEmptyCvDocument(), revision: 1, version: 1 },
    exportedAt: new Date(0).toISOString(),
    format: "working-cv-account-export",
    history: [],
    images: [],
    legalAcceptances: [],
    publicCv: null,
    version: 2,
    savedVersions: [],
  };
}

function createDependencies() {
  return {
    createExportBody: vi.fn(
      (_userId: string, { data }: AccountExportSnapshot) =>
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(JSON.stringify(data)));
            controller.close();
          },
        }),
    ),
    handleImageImport: vi.fn().mockResolvedValue(new Response(null, { status: 204 })),
    deleteUserData: vi.fn().mockResolvedValue({ status: "deleted" }),
    getSession: vi.fn().mockResolvedValue({ user: { id: "user-1" } }),
    isAllowedOrigin: vi.fn().mockReturnValue(true),
    loadAccountExport: vi
      .fn()
      .mockResolvedValue({ data: createExport(), imageKeys: new Map(), payloadNonces: new Map() }),
    clearSession: vi.fn().mockResolvedValue(null),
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
    expect(body.cvDocument?.payload).toEqual(createEmptyCvDocument());
  });

  it("never exposes stored OAuth tokens or internal record identifiers", async () => {
    const dependencies = createDependencies();
    const handler = createAccountHandler(dependencies);

    const response = await handler(new Request("https://api.working.cv/api/account/export"));
    const text = await response.text();

    expect(text).not.toMatch(/accessToken|refreshToken|idToken/);
    const body = JSON.parse(text) as AccountExport;
    expect(body.account).not.toHaveProperty("id");
    expect(body.cvDocument?.version).toBe(1);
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
    expect(dependencies.clearSession).not.toHaveBeenCalled();
  });

  it("clears the session cookie after durable account cleanup", async () => {
    const dependencies = createDependencies();
    const order: string[] = [];
    dependencies.clearSession.mockImplementation(async () => {
      order.push("revoke");
      return null;
    });
    dependencies.deleteUserData.mockImplementation(async () => {
      order.push("delete");
      return { status: "deleted" };
    });
    const handler = createAccountHandler(dependencies);

    const response = await handler(deleteRequest());

    expect(response.status).toBe(204);
    expect(order).toEqual(["delete", "revoke"]);
    expect(dependencies.deleteUserData).toHaveBeenCalledWith("user-1");
  });

  it("forwards session cookie clearing headers", async () => {
    const dependencies = createDependencies();
    const revoked = new Headers();
    revoked.append("set-cookie", "working-cv.session_token=; Max-Age=0; Path=/");
    dependencies.clearSession.mockResolvedValue(revoked);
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

  it("acknowledges a durable pending deletion when external cleanup needs a retry", async () => {
    const dependencies = createDependencies();
    dependencies.deleteUserData.mockResolvedValue({ status: "pending" });
    const response = await createAccountHandler(dependencies)(deleteRequest());

    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ status: "pending" });
    expect(dependencies.clearSession).toHaveBeenCalled();
  });
});

describe("durable account deletion", () => {
  function dependencies() {
    return {
      markRequested: vi.fn().mockResolvedValue(true),
      recordDeletion: vi.fn().mockResolvedValue(undefined),
      revokeSessions: vi.fn().mockResolvedValue(undefined),
      revokeOAuthGrants: vi.fn().mockResolvedValue(undefined),
      deleteMedia: vi.fn().mockResolvedValue(undefined),
      deleteAccount: vi.fn().mockResolvedValue(undefined),
    };
  }

  it("marks the account before revoking access and deletes the account only after media", async () => {
    const calls = dependencies();
    const order: string[] = [];
    for (const [name, fn] of Object.entries(calls)) {
      fn.mockImplementation(async () => {
        order.push(name);
        return name === "markRequested" ? true : undefined;
      });
    }

    expect(await createAccountDeletionService(calls)("owner")).toEqual({ status: "deleted" });
    expect(order).toEqual([
      "markRequested",
      "recordDeletion",
      "revokeSessions",
      "revokeOAuthGrants",
      "deleteMedia",
      "deleteAccount",
    ]);
  });

  it.each([
    "recordDeletion",
    "revokeSessions",
    "revokeOAuthGrants",
    "deleteMedia",
    "deleteAccount",
  ] as const)("preserves the deletion marker when %s fails and succeeds on retry", async (step) => {
    const calls = dependencies();
    calls[step].mockRejectedValueOnce(new Error("Temporary storage failure"));
    const remove = createAccountDeletionService(calls);

    expect(await remove("owner")).toEqual({ status: "pending" });
    if (step !== "deleteAccount") expect(calls.deleteAccount).not.toHaveBeenCalled();
    expect(await remove("owner")).toEqual({ status: "deleted" });
    expect(calls.markRequested).toHaveBeenCalledTimes(2);
    expect(calls.deleteAccount).toHaveBeenLastCalledWith("owner");
  });

  it("does not acknowledge a deletion that could not be recorded durably", async () => {
    const calls = dependencies();
    calls.markRequested.mockRejectedValue(new Error("Database unavailable"));

    await expect(createAccountDeletionService(calls)("owner")).rejects.toThrow(
      "Database unavailable",
    );
    expect(calls.revokeSessions).not.toHaveBeenCalled();
  });

  it("accepts an already deleted account without repeating cleanup", async () => {
    const calls = dependencies();
    calls.markRequested.mockResolvedValue(false);

    expect(await createAccountDeletionService(calls)("owner")).toEqual({ status: "deleted" });
    expect(calls.revokeOAuthGrants).not.toHaveBeenCalled();
  });
});

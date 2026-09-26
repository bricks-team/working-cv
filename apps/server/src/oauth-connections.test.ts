import { describe, expect, it } from "vitest";
import type { ServerBindings } from "./env";
import { createTestKv } from "./testing/test-kv";
import { createTestR2 } from "./testing/test-r2";
import { createTestOAuth } from "./testing/test-oauth";
import {
  listRuntimeOAuthConnections,
  recordRuntimeOAuthUsage,
  revokeRuntimeOAuthConnection,
  revokeRuntimeOAuthGrants,
} from "./oauth-connections";

function setup() {
  const oauth = createTestOAuth();
  const kv = createTestKv();
  const bindings: ServerBindings = {
    OAUTH_KV: kv,
    OAUTH_PROVIDER: oauth,
    AVATARS: createTestR2(),
    BETTER_AUTH_SECRET: "valid-test-secret-at-least-32-characters",
    BETTER_AUTH_URL: "https://api.example.com",
    WEB_ORIGINS: "https://example.com",
    CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
    CV_DOCUMENT_KEY_V1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  };
  return { bindings, kv, oauth };
}

const grant = {
  id: "grant-1",
  clientId: "client-1",
  createdAt: 1_700_000_000,
  metadata: { clientName: "CV editor" },
  scope: ["working-cv:read"],
  userId: "owner",
};

describe("connected OAuth apps", () => {
  it("lists the owner grants across pages with recorded usage", async () => {
    const { bindings, kv, oauth } = setup();
    oauth.listUserGrants
      .mockResolvedValueOnce({ items: [grant], cursor: "next" })
      .mockResolvedValueOnce({ items: [] });
    kv.get.mockResolvedValue("2026-09-26T10:00:00.000Z");
    expect(await listRuntimeOAuthConnections(bindings, "owner")).toEqual([
      {
        id: "grant-1",
        clientId: "client-1",
        clientName: "CV editor",
        createdAt: "2023-11-14T22:13:20.000Z",
        expiresAt: null,
        lastUsedAt: "2026-09-26T10:00:00.000Z",
        scopes: ["working-cv:read"],
      },
    ]);
    expect(oauth.listUserGrants).toHaveBeenNthCalledWith(2, "owner", {
      cursor: "next",
      limit: 100,
    });
  });

  it("refuses to revoke a different owner grant", async () => {
    const { bindings, oauth } = setup();
    oauth.listUserGrants.mockResolvedValue({ items: [grant] });
    expect(await revokeRuntimeOAuthConnection(bindings, "owner", "other-grant")).toBe(false);
    expect(oauth.revokeGrant).not.toHaveBeenCalled();
  });

  it("revokes an owner grant and removes its usage record", async () => {
    const { bindings, kv, oauth } = setup();
    oauth.listUserGrants.mockResolvedValue({ items: [grant] });
    expect(await revokeRuntimeOAuthConnection(bindings, "owner", "grant-1")).toBe(true);
    expect(oauth.revokeGrant).toHaveBeenCalledWith("grant-1", "owner");
    expect(kv.delete).toHaveBeenCalledWith("working-cv:oauth-usage:owner:grant-1");
  });

  it("records use without storing a bearer token", async () => {
    const { bindings, kv } = setup();
    const now = new Date("2026-09-26T10:00:00.000Z");
    await recordRuntimeOAuthUsage(bindings, "owner", "grant-1", now, async () => true);
    expect(kv.put).toHaveBeenCalledWith("working-cv:oauth-usage:owner:grant-1", now.toISOString(), {
      expirationTtl: 2_678_400,
    });
  });

  it("removes a late connection-use write after its account was deleted", async () => {
    const { bindings, kv } = setup();
    await recordRuntimeOAuthUsage(bindings, "owner", "grant-1", new Date(), async () => false);
    expect(kv.delete).toHaveBeenCalledWith("working-cv:oauth-usage:owner:grant-1");
    expect(kv.delete).toHaveBeenCalledTimes(3);
  });

  it("cleans bounded token, grant and orphaned usage prefixes during account deletion", async () => {
    const { bindings, kv, oauth } = setup();
    kv.list.mockImplementation(async ({ prefix } = {}) => ({
      cacheStatus: null,
      keys: [{ name: `${prefix}example` }],
      list_complete: true,
    }));
    expect(await revokeRuntimeOAuthGrants(bindings, "owner")).toBe(true);
    expect(oauth.revokeGrant).not.toHaveBeenCalled();
    expect(kv.list.mock.calls.map(([options]) => options?.prefix)).toEqual([
      "token:owner:",
      "grant:owner:",
      "working-cv:oauth-usage:owner:",
    ]);
    expect(kv.list.mock.calls.every(([options]) => options?.limit === 5)).toBe(true);
    expect(kv.delete).toHaveBeenCalledWith("working-cv:oauth-usage:owner:example");
  });

  it("fails closed when OAuth revocation is unavailable", async () => {
    await expect(revokeRuntimeOAuthGrants({}, "owner")).rejects.toThrow(
      "OAuth storage is unavailable",
    );
  });
});

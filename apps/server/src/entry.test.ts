import { expect, it, vi } from "vitest";
import { getOAuthBindings } from "./entry";
import { createDocumentTestContext } from "./testing/local-d1";
import { createTestKv } from "./testing/test-kv";
import { createTestR2 } from "./testing/test-r2";
import { createTestOAuth } from "./testing/test-oauth";

vi.mock("./index", () => ({ default: {} }));
vi.mock("./mcp", () => ({ mcpApiHandler: {} }));
vi.mock("@cloudflare/workers-oauth-provider", () => ({
  OAuthProvider: class {
    fetch = vi.fn();
  },
  AuthorizationError: class extends Error {},
  getOAuthApi: (_options: unknown, bindings: { OAUTH_KV: KVNamespace }) => ({
    namespace: bindings.OAUTH_KV,
  }),
}));

it("shares guarded OAuth storage and replaces a helper captured from unguarded bindings", async () => {
  const { context, sqlite } = await createDocumentTestContext();
  const raw = createTestKv();
  const prior = createTestOAuth();
  const bindings = {
    ...context.bindings,
    OAUTH_KV: raw,
    OAUTH_PROVIDER: prior,
    AVATARS: createTestR2(),
    BETTER_AUTH_SECRET: "test-secret-at-least-thirty-two-characters",
    BETTER_AUTH_URL: "https://api.example.test",
    WEB_ORIGINS: "https://example.test",
    CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
    CV_DOCUMENT_KEY_V1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  };
  try {
    const guarded = getOAuthBindings(bindings);
    expect(getOAuthBindings(bindings)).toBe(guarded);
    expect(getOAuthBindings(guarded)).toBe(guarded);
    expect(guarded.OAUTH_PROVIDER).not.toBe(prior);
    expect(Reflect.get(guarded.OAUTH_PROVIDER ?? {}, "namespace")).toBe(guarded.OAUTH_KV);
    expect(bindings.OAUTH_PROVIDER).toBe(prior);
    if (!guarded.OAUTH_KV) throw new Error("Missing guarded storage");
    await guarded.OAUTH_KV.put("grant:owner:grant", "private metadata");
    expect(raw.put).toHaveBeenCalledWith("grant:owner:grant", "private metadata", undefined);
    expect(raw.put.mock.calls.some(([key]) => key.startsWith("working-cv:media-write:"))).toBe(
      true,
    );
    sqlite.exec("UPDATE user SET deletion_requested_at = 1 WHERE id = 'owner'");
    raw.put.mockClear();
    await expect(guarded.OAUTH_KV.put("token:owner:grant:token", "private token")).rejects.toThrow(
      "Account is unavailable",
    );
    expect(raw.put).not.toHaveBeenCalled();
  } finally {
    sqlite.close();
  }
});

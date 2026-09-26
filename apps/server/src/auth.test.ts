import { describe, expect, it, vi } from "vitest";
import { createDocumentTestContext } from "./testing/local-d1";
import { createTestR2 } from "./testing/test-r2";
import {
  createGoogleOAuthOptions,
  createAuthDatabaseHooks,
  createProductionCookieOptions,
  createSessionStorage,
  removeStoredOAuthTokens,
} from "./auth";

describe("Google OAuth configuration", () => {
  it("requests the identity scopes needed for sign-in and profile display", () => {
    expect(createGoogleOAuthOptions("client-id", "client-secret")).toEqual({
      clientId: "client-id",
      clientSecret: "client-secret",
      disableDefaultScope: true,
      disableIdTokenSignIn: true,
      scope: ["openid", "email", "profile"],
    });
  });
});

describe("production session cookie configuration", () => {
  it("shares secure auth cookies with the web worker", () => {
    expect(createProductionCookieOptions("https://api.working.cv")).toEqual({
      cookiePrefix: "working-cv",
      crossSubDomainCookies: {
        enabled: true,
        domain: "working.cv",
      },
      useSecureCookies: true,
    });
  });

  it("keeps local auth cookies host-only", () => {
    expect(createProductionCookieOptions("http://localhost:8787")).toBeUndefined();
  });
});

describe("authentication secret storage", () => {
  it("removes provider bearer tokens before account persistence", () => {
    expect(
      removeStoredOAuthTokens({
        accessToken: "access",
        accountId: "provider-account",
        idToken: "identity",
        refreshToken: "refresh",
      }),
    ).toEqual({
      accessToken: null,
      accountId: "provider-account",
      idToken: null,
      refreshToken: null,
    });
  });

  it("preserves the authentication session TTL in KV", async () => {
    const put = vi.fn();
    const namespace = {
      delete: vi.fn(),
      get: vi.fn(),
      put,
    };
    const storage = createSessionStorage(namespace);

    await storage.set("session:token", "value", 300);

    expect(put).toHaveBeenCalledWith("session:token", "value", {
      expirationTtl: 300,
    });
  });
});

describe("remote avatar ingestion lifecycle", () => {
  it("uses the session owner and compensates a remote avatar received after account deletion", async () => {
    const { context, sqlite } = await createDocumentTestContext();
    sqlite.exec(
      "UPDATE user SET image='https://lh3.googleusercontent.com/avatar' WHERE id='owner'",
    );
    const bucket = createTestR2();
    const bindings = {
      ...context.bindings,
      AVATARS: bucket,
      BETTER_AUTH_SECRET: "valid-test-secret-at-least-32-characters",
      BETTER_AUTH_URL: "https://api.example.com",
      WEB_ORIGINS: "https://example.com",
      CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
      CV_DOCUMENT_KEY_V1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    };
    const hooks = createAuthDatabaseHooks(
      bindings,
      "https://api.example.com",
      String(bindings.BETTER_AUTH_SECRET),
    );
    let entered: () => void = () => undefined;
    const started = new Promise<void>((resolve) => {
      entered = resolve;
    });
    let release: (response: Response) => void = () => {
      throw new Error("Fetch was not started");
    };
    const pending = new Promise<Response>((resolve) => {
      release = resolve;
    });
    vi.spyOn(globalThis, "fetch").mockImplementation(() => {
      entered();
      return pending;
    });
    try {
      const session = { id: "session-id", userId: "owner" };
      const ingest = hooks.session.create.after(session, null);
      await started;
      sqlite.exec("DELETE FROM user WHERE id='owner'");
      release(
        new Response(new Uint8Array([0xff, 0xd8, 0xff]), {
          headers: { "content-type": "image/jpeg" },
        }),
      );
      await ingest;
      expect(bucket.put).toHaveBeenCalledWith(
        "avatars/owner",
        expect.any(ArrayBuffer),
        expect.any(Object),
      );
      expect(bucket.delete).toHaveBeenCalledWith("avatars/owner");
      expect(sqlite.prepare("SELECT id FROM user WHERE id='owner'").get()).toBeUndefined();
    } finally {
      vi.restoreAllMocks();
      sqlite.close();
    }
  });
});

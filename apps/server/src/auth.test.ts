import { describe, expect, it, vi } from "vitest";
import {
  createAccountLinkingOptions,
  createGoogleOAuthOptions,
  createProductionCookieOptions,
  createSessionStorage,
  removeStoredOAuthTokens,
} from "./auth";

describe("explicit account linking", () => {
  it("allows a signed-in user to link a provider with a different email without implicit linking", () => {
    expect(createAccountLinkingOptions()).toEqual({
      enabled: true,
      allowDifferentEmails: true,
      allowUnlinkingAll: false,
      disableImplicitLinking: true,
      trustedProviders: ["google", "discord", "twitter", "linkedin"],
    });
  });
});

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

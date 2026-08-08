import { describe, expect, it } from "vitest";
import { createGoogleOAuthOptions, createProductionCookieOptions } from "../auth";

describe("Google OAuth configuration", () => {
  it("requests the identity scopes needed for sign-in and profile display", () => {
    expect(createGoogleOAuthOptions("client-id", "client-secret")).toEqual({
      clientId: "client-id",
      clientSecret: "client-secret",
      disableDefaultScope: true,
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

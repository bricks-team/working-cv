import { describe, expect, it } from "vitest";
import { createGoogleOAuthOptions } from "../auth";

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

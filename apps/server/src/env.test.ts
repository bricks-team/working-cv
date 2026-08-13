import { describe, expect, it } from "vitest";
import { parseServerEnv, requireDbBinding } from "./env";

const validInput = {
  BETTER_AUTH_SECRET: "a-secure-test-secret-with-32-characters",
  BETTER_AUTH_URL: "http://localhost:8787",
  WEB_ORIGINS: "http://localhost:3000",
};

describe("parseServerEnv", () => {
  it("accepts the minimal server environment", () => {
    expect(parseServerEnv(validInput)).toMatchObject(validInput);
  });

  it("rejects placeholder secrets without exposing their value", () => {
    const placeholder = "your-secret-here";

    try {
      parseServerEnv({ ...validInput, BETTER_AUTH_SECRET: placeholder });
      throw new Error("expected placeholder secret to be rejected");
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toContain("BETTER_AUTH_SECRET");
      expect((error as Error).message).not.toContain(placeholder);
    }
  });

  it("rejects invalid public URLs", () => {
    expect(() => parseServerEnv({ ...validInput, BETTER_AUTH_URL: "ftp://working.cv" })).toThrow(
      "BETTER_AUTH_URL",
    );
  });

  it("requires OAuth credentials in complete pairs", () => {
    expect(() => parseServerEnv({ ...validInput, GOOGLE_CLIENT_ID: "client-id" })).toThrow(
      "GOOGLE_CLIENT_SECRET",
    );
  });

  it("normalizes empty optional credentials", () => {
    expect(
      parseServerEnv({ ...validInput, GOOGLE_CLIENT_ID: "" }).GOOGLE_CLIENT_ID,
    ).toBeUndefined();
  });

  it("requires account recovery KEKs to be base64-encoded 256-bit keys", () => {
    expect(() => parseServerEnv({ ...validInput, ACCOUNT_RECOVERY_KEK: "too-short" })).toThrow(
      "ACCOUNT_RECOVERY_KEK",
    );
    expect(
      parseServerEnv({
        ...validInput,
        ACCOUNT_RECOVERY_KEK_NEXT: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
      }).ACCOUNT_RECOVERY_KEK_NEXT,
    ).toBe("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
  });
});

describe("requireDbBinding", () => {
  it("rejects a missing D1 binding", () => {
    expect(() => requireDbBinding(undefined)).toThrow("DB");
  });
});

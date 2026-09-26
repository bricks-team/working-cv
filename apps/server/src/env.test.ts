import { describe, expect, it } from "vitest";
import { parseServerEnv, requireDbBinding } from "./env";

const validInput = {
  BETTER_AUTH_SECRET: "a-secure-test-secret-with-32-characters",
  BETTER_AUTH_URL: "http://localhost:8787",
  CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
  CV_DOCUMENT_KEY_V1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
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

  it("rejects an invalid CV document keyring", () => {
    expect(() => parseServerEnv({ ...validInput, CV_DOCUMENT_ACTIVE_KEY_ID: "v2" })).toThrow(
      "CV_DOCUMENT_ACTIVE_KEY_ID, CV_DOCUMENT_KEY_V2",
    );
  });

  it("allows a retired key to be removed after switching to a configured active key", () => {
    expect(
      parseServerEnv({
        ...validInput,
        CV_DOCUMENT_ACTIVE_KEY_ID: "v2",
        CV_DOCUMENT_KEY_V1: undefined,
        CV_DOCUMENT_KEY_V2: validInput.CV_DOCUMENT_KEY_V1,
      }),
    ).toMatchObject({
      CV_DOCUMENT_ACTIVE_KEY_ID: "v2",
      CV_DOCUMENT_KEY_V2: validInput.CV_DOCUMENT_KEY_V1,
    });
    expect(() => parseServerEnv({ ...validInput, CV_DOCUMENT_KEY_V1: undefined })).toThrow(
      "CV_DOCUMENT_ACTIVE_KEY_ID",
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
});

describe("requireDbBinding", () => {
  it("rejects a missing D1 binding", () => {
    expect(() => requireDbBinding(undefined)).toThrow("DB");
  });
});

import { describe, expect, it } from "vitest";
import { createShareToken, isShareToken } from "./share-token";

describe("share tokens", () => {
  it("produces url safe tokens of a fixed length", () => {
    const token = createShareToken();

    expect(isShareToken(token)).toBe(true);
    expect(token).not.toContain("+");
    expect(token).not.toContain("/");
    expect(token).not.toContain("=");
  });

  it("does not repeat across many draws", () => {
    const tokens = new Set(Array.from({ length: 500 }, () => createShareToken()));

    expect(tokens.size).toBe(500);
  });

  it("rejects values that are not tokens", () => {
    expect(isShareToken("short")).toBe(false);
    expect(isShareToken("has spaces in it here!")).toBe(false);
    expect(isShareToken(null)).toBe(false);
  });
});

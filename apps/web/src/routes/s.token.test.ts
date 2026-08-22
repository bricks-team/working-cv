import { describe, expect, it } from "vitest";
import { isShareTokenParam } from "./s.$token";

describe("share token parameter", () => {
  it("accepts a 128-bit base64url token", () => {
    expect(isShareTokenParam("abcdefghij_KLMNOPQRS-")).toBe(false);
    expect(isShareTokenParam("abcdefghij_KLMNOPQRS-x")).toBe(true);
  });

  it("rejects values that are not a token so guessing cannot reach the API", () => {
    expect(isShareTokenParam("")).toBe(false);
    expect(isShareTokenParam("../../dashboard")).toBe(false);
    expect(isShareTokenParam("a".repeat(23))).toBe(false);
    expect(isShareTokenParam("%20aaaaaaaaaaaaaaaaaaa")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { getUsernameError, normalizeUsername } from "../validators";

describe("username form validators", () => {
  it.each([
    ["", "required"],
    ["ab", "minLength"],
    ["Ada Lovelace", "invalidChars"],
    ["dashboard", "reserved"],
  ])("returns %s for %s", (value, expected) => {
    expect(getUsernameError(value)).toBe(expected);
  });

  it("accepts lowercase usernames and normalizes the submitted value", () => {
    expect(getUsernameError("Ada_Lovelace")).toBeUndefined();
    expect(normalizeUsername(" Ada_Lovelace ")).toBe("ada_lovelace");
  });
});

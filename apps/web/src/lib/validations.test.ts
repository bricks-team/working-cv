import { describe, expect, it } from "vitest";
import { isReservedUsername } from "~/lib/validations";

describe("isReservedUsername", () => {
  it.each([
    ["api", true],
    ["dashboard", true],
    ["_next", true],
    ["working-cv", true],
    ["apple", true],
    ["Google", true],
    ["ko", true],
    ["API", true],
    ["johndoe", false],
    ["cooldev123", false],
  ])("classifies %s as reserved=%s", (username, expected) => {
    expect(isReservedUsername(username)).toBe(expected);
  });
});

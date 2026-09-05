import { describe, expect, it } from "vitest";
import { isReservedUsername, isValidUsername, normalizeUsername } from ".";

describe("username policy", () => {
  it.each(["dashboard", "explore", "faq", "legals", "login", "mcp", "onboarding"])(
    "reserves application route %s",
    (username) => expect(isReservedUsername(username)).toBe(true),
  );

  it.each(["apple", "Google", "nvidia", "working-cv"])("reserves protected handle %s", (username) =>
    expect(isReservedUsername(username)).toBe(true),
  );

  it.each(["عربي", "аррӏе", "ａｐｐｌｅ", "name.works", "a"])(
    "rejects non-ASCII or structurally invalid handle %s",
    (username) => expect(isValidUsername(username)).toBe(false),
  );

  it("normalizes casing and surrounding whitespace", () => {
    expect(normalizeUsername("  Jane_Doe  ")).toBe("jane_doe");
    expect(isValidUsername("  Jane_Doe  ")).toBe(true);
  });
});

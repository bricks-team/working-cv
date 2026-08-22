import { describe, expect, it } from "vitest";
import { routes } from "~/constants/routes";
import { isReservedUsername } from "@working-cv/username";

function collectRoutePaths(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (!value || typeof value !== "object") return [];
  return Object.values(value).flatMap(collectRoutePaths);
}

describe("isReservedUsername", () => {
  it.each([
    ["api", true],
    ["dashboard", true],
    ["faq", true],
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

  it("reserves every static top-level route", () => {
    const routeUsernames = new Set(
      collectRoutePaths(routes)
        .map((path) => path.split("/").find(Boolean))
        .filter((username): username is string => Boolean(username)),
    );

    expect([...routeUsernames].filter((username) => !isReservedUsername(username))).toEqual([]);
  });
});

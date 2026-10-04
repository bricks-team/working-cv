import { describe, expect, it } from "vitest";
import { normalizeDirectorySearch } from "./data";

describe("directory search normalization", () => {
  it.each([
    ["  ＳＡＭＳＵＮＧ   Electronics  ", "samsung electronics"],
    ["  Ｓｅｏｕｌ   National  ", "seoul national"],
    ["  삼성전자 ", "삼성전자"],
    ["  서울대학교 ", "서울대학교"],
  ])("normalizes company and school query %s", (input, expected) => {
    expect(normalizeDirectorySearch(input)).toBe(expected);
  });
});

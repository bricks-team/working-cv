import { describe, expect, it } from "vitest";
import { likeContains, normalizeDirectoryFilter } from "./data";

describe("directory filter normalization", () => {
  it("normalizes width, whitespace, and surrounding space", () => {
    expect(normalizeDirectoryFilter("  Ｓｅｏｕｌ   Korea  ")).toBe("Seoul Korea");
  });

  it("preserves localized values", () => {
    expect(normalizeDirectoryFilter(" 서울 ")).toBe("서울");
  });

  it("treats blank and missing values as no filter", () => {
    expect(normalizeDirectoryFilter("   ")).toBeNull();
    expect(normalizeDirectoryFilter(null)).toBeNull();
    expect(normalizeDirectoryFilter(undefined)).toBeNull();
  });

  it("caps the filter length so a long value cannot drive an expensive scan", () => {
    expect(normalizeDirectoryFilter("a".repeat(200))).toHaveLength(80);
  });
});

describe("directory LIKE patterns", () => {
  it("wraps the term so it matches anywhere in the column", () => {
    expect(likeContains("react")).toBe("%react%");
  });

  it("escapes wildcards so a search term cannot widen its own match", () => {
    expect(likeContains("100%")).toBe("%100\\%%");
    expect(likeContains("a_b")).toBe("%a\\_b%");
    expect(likeContains("back\\slash")).toBe("%back\\\\slash%");
  });
});

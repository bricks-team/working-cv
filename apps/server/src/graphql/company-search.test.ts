import { describe, expect, it } from "vitest";
import { normalizeCompanySearch, normalizeSchoolSearch } from "./data";

describe("company search", () => {
  it("normalizes width, case, whitespace, and surrounding space", () => {
    expect(normalizeCompanySearch("  ＳＡＭＳＵＮＧ   Electronics  ")).toBe("samsung electronics");
  });

  it("preserves localized names while normalizing their width", () => {
    expect(normalizeCompanySearch("  삼성전자 ")).toBe("삼성전자");
  });
});

describe("school search", () => {
  it("uses the same width, case, and whitespace normalization as company search", () => {
    expect(normalizeSchoolSearch("  Ｓｅｏｕｌ   National  ")).toBe("seoul national");
    expect(normalizeSchoolSearch("  서울대학교 ")).toBe("서울대학교");
  });
});

import { describe, expect, it } from "vitest";
import { normalizeCompanySearch } from "./data";

describe("company search", () => {
  it("normalizes width, case, whitespace, and surrounding space", () => {
    expect(normalizeCompanySearch("  ＳＡＭＳＵＮＧ   Electronics  ")).toBe("samsung electronics");
  });

  it("preserves localized names while normalizing their width", () => {
    expect(normalizeCompanySearch("  삼성전자 ")).toBe("삼성전자");
  });
});

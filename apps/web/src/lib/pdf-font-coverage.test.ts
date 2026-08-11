import { describe, expect, it } from "vitest";
import { supportsPretendardPdfSubset } from "./pdf-font-coverage";

describe("supportsPretendardPdfSubset", () => {
  it("accepts the common Korean, Latin, and punctuation used by resumes", () => {
    expect(
      supportsPretendardPdfSubset(
        "경력 학력 프로젝트 Engineering 2020-01 – 현재 (6년 8개월) · 서울, 대한민국",
      ),
    ).toBe(true);
  });

  it("falls back when the compact font does not contain an authored glyph", () => {
    expect(supportsPretendardPdfSubset("갂")).toBe(false);
  });
});

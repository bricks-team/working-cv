import { describe, expect, it } from "vitest";
import { formatCvDuration } from "./cv-duration";

describe("formatCvDuration", () => {
  it("uses years after twelve months and omits empty durations", () => {
    expect(formatCvDuration(0, "ko")).toBeNull();
    expect(formatCvDuration(11, "ko")).toBe("11개월");
    expect(formatCvDuration(12, "ko")).toBe("1년");
    expect(formatCvDuration(13, "ko")).toBe("1년 1개월");
    expect(formatCvDuration(65, "ko")).toBe("5년 5개월");
  });

  it("uses compact English duration labels", () => {
    expect(formatCvDuration(12, "en")).toBe("1 yr");
    expect(formatCvDuration(65, "en")).toBe("5 yr 5 mos");
  });

  it("formats East Asian duration labels without English abbreviations", () => {
    expect(formatCvDuration(13, "ja")).toBe("1年1か月");
    expect(formatCvDuration(13, "zh-Hans")).toBe("1年1个月");
    expect(formatCvDuration(13, "zh-Hant")).toBe("1年1個月");
  });
});

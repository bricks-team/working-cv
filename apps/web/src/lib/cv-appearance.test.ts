import { describe, expect, it } from "vitest";
import { createCvAppearancePalette, normalizeCvAppearanceColor } from "./cv-appearance";

describe("CV themes", () => {
  it("normalizes the selected color", () => {
    expect(normalizeCvAppearanceColor("#a1b2c3")).toBe("#A1B2C3");
  });

  it("uses light text on dark custom backgrounds", () => {
    expect(createCvAppearancePalette("#101820").primaryTextColor).toBe("#FFFFFF");
    expect(createCvAppearancePalette("#FFF8ED").primaryTextColor).toBe("#242321");
  });
});

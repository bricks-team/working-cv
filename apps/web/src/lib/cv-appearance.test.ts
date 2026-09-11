import { describe, expect, it } from "vitest";
import {
  createCvAppearancePalette,
  isCvAppearance,
  normalizeCvAppearanceColor,
} from "./cv-appearance";

describe("CV themes", () => {
  it("accepts six-digit colors and normalizes the saved value", () => {
    expect(isCvAppearance({ backgroundColor: "#a1b2c3" })).toBe(true);
    expect(normalizeCvAppearanceColor("#a1b2c3")).toBe("#A1B2C3");
    expect(isCvAppearance({ backgroundColor: "red" })).toBe(false);
  });

  it("uses light text on dark custom backgrounds", () => {
    expect(createCvAppearancePalette("#101820").primaryTextColor).toBe("#FFFFFF");
    expect(createCvAppearancePalette("#FFF8ED").primaryTextColor).toBe("#242321");
  });
});

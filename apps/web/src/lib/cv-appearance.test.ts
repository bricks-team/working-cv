import { describe, expect, it } from "vitest";
import {
  createCvAppearancePalette,
  cvAppearancePresets,
  normalizeCvAppearanceColor,
} from "./cv-appearance";

function luminance(color: string): number {
  const rgb = Number.parseInt(color.slice(1), 16);
  const linearize = (value: number) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };

  return (
    linearize((rgb >> 16) & 255) * 0.2126 +
    linearize((rgb >> 8) & 255) * 0.7152 +
    linearize(rgb & 255) * 0.0722
  );
}

function contrastRatio(foreground: string, background: string): number {
  const values = [luminance(foreground), luminance(background)];
  return (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
}

function paletteContrastRatios(backgroundColor: string): number[] {
  const palette = createCvAppearancePalette(backgroundColor);

  return [palette.primaryTextColor, palette.secondaryTextColor, palette.tertiaryTextColor].flatMap(
    (foreground) =>
      [backgroundColor, palette.subtleSurfaceColor].map((background) =>
        contrastRatio(foreground, background),
      ),
  );
}

describe("CV themes", () => {
  it("normalizes the selected color", () => {
    expect(normalizeCvAppearanceColor("#a1b2c3")).toBe("#A1B2C3");
  });

  it("uses light text on dark custom backgrounds", () => {
    expect(createCvAppearancePalette("#101820").primaryTextColor).toBe("#FFFFFF");
    expect(createCvAppearancePalette("#FFF8ED").primaryTextColor).toBe("#242321");
  });

  it.each([
    ...Object.values(cvAppearancePresets),
    "#000000",
    "#999999",
    "#808080",
    "#777777",
    "#757575",
    "#FF0000",
    "#00FF00",
    "#0000FF",
    "#FFFF00",
    "#00FFFF",
    "#FF00FF",
  ])("keeps every text level readable on %s and its subtle surface", (background) => {
    expect(Math.min(...paletteContrastRatios(background))).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps text readable throughout the full gray scale", () => {
    for (let channel = 0; channel <= 255; channel += 1) {
      const color = `#${channel.toString(16).padStart(2, "0").repeat(3)}`;
      expect(Math.min(...paletteContrastRatios(color))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps text readable across custom color hues and brightness levels", () => {
    for (let red = 0; red <= 255; red += 51) {
      for (let green = 0; green <= 255; green += 51) {
        for (let blue = 0; blue <= 255; blue += 51) {
          const color = `#${[red, green, blue]
            .map((channel) => channel.toString(16).padStart(2, "0"))
            .join("")}`;
          expect(Math.min(...paletteContrastRatios(color))).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });
});

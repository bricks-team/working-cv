import type { CvAppearance } from "@working-cv/cv-document";

export const cvAppearancePresets = {
  white: "#FFFFFF",
  sand: "#FFF8ED",
  mist: "#F3F8FA",
  blush: "#FFF5F5",
  sage: "#F2F8F1",
  lavender: "#F8F5FF",
  midnight: "#18212F",
} as const;

export type CvAppearancePreset = keyof typeof cvAppearancePresets;

export const defaultCvAppearance: CvAppearance = {
  backgroundColor: cvAppearancePresets.white,
};

export function normalizeCvAppearanceColor(color: string): string {
  return color.toUpperCase();
}

function linearizeColorChannel(channel: number): number {
  const normalized = channel / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

type RgbColor = [number, number, number];

function parseColor(color: string): RgbColor {
  return [
    Number.parseInt(color.slice(1, 3), 16),
    Number.parseInt(color.slice(3, 5), 16),
    Number.parseInt(color.slice(5, 7), 16),
  ];
}

function formatColor(color: RgbColor): string {
  return `#${color.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

function getLuminance([red, green, blue]: RgbColor): number {
  return (
    linearizeColorChannel(red) * 0.2126 +
    linearizeColorChannel(green) * 0.7152 +
    linearizeColorChannel(blue) * 0.0722
  );
}

function getContrastRatio(firstLuminance: number, secondLuminance: number): number {
  return (
    (Math.max(firstLuminance, secondLuminance) + 0.05) /
    (Math.min(firstLuminance, secondLuminance) + 0.05)
  );
}

function mixColors(color: RgbColor, target: RgbColor, targetWeight: number): RgbColor {
  return [
    Math.round(color[0] + (target[0] - color[0]) * targetWeight),
    Math.round(color[1] + (target[1] - color[1]) * targetWeight),
    Math.round(color[2] + (target[2] - color[2]) * targetWeight),
  ];
}

/** The fallback must meet WCAG AA's 4.5:1 minimum against the reference luminance. */
function ensureContrast(color: RgbColor, referenceLuminance: number, fallback: RgbColor): RgbColor {
  if (getContrastRatio(getLuminance(color), referenceLuminance) >= 4.5) {
    return color;
  }

  let lowerWeight = 0;
  let upperWeight = 255;

  while (upperWeight - lowerWeight > 1) {
    const weight = Math.floor((lowerWeight + upperWeight) / 2);
    const candidate = mixColors(color, fallback, weight / 255);

    if (getContrastRatio(getLuminance(candidate), referenceLuminance) >= 4.5) {
      upperWeight = weight;
    } else {
      lowerWeight = weight;
    }
  }

  return mixColors(color, fallback, upperWeight / 255);
}

export function createCvAppearancePalette(backgroundColor: string) {
  const background = parseColor(backgroundColor);
  const luminance = getLuminance(background);
  const useLightText = getContrastRatio(luminance, 1) > getContrastRatio(luminance, 0);
  const fallback: RgbColor = useLightText ? [255, 255, 255] : [0, 0, 0];
  const primary = parseColor(useLightText ? "#FFFFFF" : "#242321");
  const surface = ensureContrast(
    mixColors(background, primary, useLightText ? 0.12 : 0.07),
    getLuminance(fallback),
    background,
  );
  const textReferenceLuminance = useLightText
    ? Math.max(luminance, getLuminance(surface))
    : Math.min(luminance, getLuminance(surface));
  const textColor = (color: RgbColor) =>
    formatColor(ensureContrast(color, textReferenceLuminance, fallback));

  return {
    borderColor: formatColor(mixColors(background, primary, useLightText ? 0.28 : 0.18)),
    primaryTextColor: textColor(primary),
    secondaryTextColor: textColor(parseColor(useLightText ? "#E7E5E4" : "#625F5A")),
    subtleSurfaceColor: formatColor(surface),
    tertiaryTextColor: textColor(parseColor(useLightText ? "#D6D3D1" : "#7A756F")),
  };
}

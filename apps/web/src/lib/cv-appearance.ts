export const cvAppearancePresets = {
  white: "#FFFFFF",
  sand: "#FFF8ED",
  mist: "#F3F8FA",
  blush: "#FFF5F5",
  sage: "#F2F8F1",
} as const;

export type CvAppearancePreset = keyof typeof cvAppearancePresets;

export interface CvAppearance {
  readonly backgroundColor: string;
}

export const defaultCvAppearance: CvAppearance = {
  backgroundColor: cvAppearancePresets.white,
};

const hexColorPattern = /^#[0-9a-f]{6}$/i;

export function normalizeCvAppearanceColor(color: string): string {
  return color.toUpperCase();
}

export function isCvAppearance(value: unknown): value is CvAppearance {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const appearance = value as Record<string, unknown>;
  return (
    Object.keys(appearance).length === 1 &&
    typeof appearance.backgroundColor === "string" &&
    hexColorPattern.test(appearance.backgroundColor)
  );
}

function linearizeColorChannel(channel: number): number {
  const normalized = channel / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

export function createCvAppearancePalette(backgroundColor: string) {
  const red = Number.parseInt(backgroundColor.slice(1, 3), 16);
  const green = Number.parseInt(backgroundColor.slice(3, 5), 16);
  const blue = Number.parseInt(backgroundColor.slice(5, 7), 16);
  const luminance =
    linearizeColorChannel(red) * 0.2126 +
    linearizeColorChannel(green) * 0.7152 +
    linearizeColorChannel(blue) * 0.0722;
  const dark = luminance < 0.36;

  return dark
    ? {
        borderColor: `color-mix(in srgb, #FFFFFF 28%, ${backgroundColor})`,
        primaryTextColor: "#FFFFFF",
        secondaryTextColor: "#E7E5E4",
        subtleSurfaceColor: `color-mix(in srgb, #FFFFFF 12%, ${backgroundColor})`,
        tertiaryTextColor: "#D6D3D1",
      }
    : {
        borderColor: `color-mix(in srgb, #242321 18%, ${backgroundColor})`,
        primaryTextColor: "#242321",
        secondaryTextColor: "#625F5A",
        subtleSurfaceColor: `color-mix(in srgb, #242321 7%, ${backgroundColor})`,
        tertiaryTextColor: "#7A756F",
      };
}

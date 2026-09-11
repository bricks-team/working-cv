export const cvAppearanceBackgrounds = {
  white: {
    backgroundColor: "#FFFFFF",
    decorationColor: "#D8DADC",
    tagBackgroundColor: "#F2F3F4",
  },
  sand: {
    backgroundColor: "#FFF8ED",
    decorationColor: "#D99A66",
    tagBackgroundColor: "#F7E8D8",
  },
  mist: {
    backgroundColor: "#F3F8FA",
    decorationColor: "#72A9B5",
    tagBackgroundColor: "#E0EDF0",
  },
  blush: {
    backgroundColor: "#FFF5F5",
    decorationColor: "#D3939E",
    tagBackgroundColor: "#F5E1E4",
  },
  lavender: {
    backgroundColor: "#F8F5FF",
    decorationColor: "#A691C8",
    tagBackgroundColor: "#EAE3F5",
  },
} as const;

export const cvAppearanceDecorations = ["none", "dots", "frame"] as const;

export type CvAppearanceBackground = keyof typeof cvAppearanceBackgrounds;
export type CvAppearanceDecoration = (typeof cvAppearanceDecorations)[number];

export interface CvAppearance {
  readonly background: CvAppearanceBackground;
  readonly decoration: CvAppearanceDecoration;
}

export const defaultCvAppearance: CvAppearance = {
  background: "white",
  decoration: "none",
};

export function isCvAppearance(value: unknown): value is CvAppearance {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const appearance = value as Record<string, unknown>;
  return (
    Object.keys(appearance).length === 2 &&
    typeof appearance.background === "string" &&
    appearance.background in cvAppearanceBackgrounds &&
    cvAppearanceDecorations.includes(appearance.decoration as CvAppearanceDecoration)
  );
}

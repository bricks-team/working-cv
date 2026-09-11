export const cvPdfBackgrounds = {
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

export const cvPdfDecorations = ["none", "dots", "frame"] as const;

export type CvPdfBackground = keyof typeof cvPdfBackgrounds;
export type CvPdfDecoration = (typeof cvPdfDecorations)[number];

export interface CvPdfAppearance {
  readonly background: CvPdfBackground;
  readonly decoration: CvPdfDecoration;
}

export const defaultCvPdfAppearance: CvPdfAppearance = {
  background: "white",
  decoration: "none",
};

export const cvPdfBackgrounds = {
  white: {
    backgroundColor: "#FFFFFF",
    borderColor: "#D8DADC",
    tagBackgroundColor: "#F2F3F4",
  },
  sand: {
    backgroundColor: "#FFF8ED",
    borderColor: "#D99A66",
    tagBackgroundColor: "#F7E8D8",
  },
  mist: {
    backgroundColor: "#F3F8FA",
    borderColor: "#72A9B5",
    tagBackgroundColor: "#E0EDF0",
  },
  blush: {
    backgroundColor: "#FFF5F5",
    borderColor: "#D3939E",
    tagBackgroundColor: "#F5E1E4",
  },
  lavender: {
    backgroundColor: "#F8F5FF",
    borderColor: "#A691C8",
    tagBackgroundColor: "#EAE3F5",
  },
} as const;

export type CvPdfBackground = keyof typeof cvPdfBackgrounds;

export interface CvPdfAppearance {
  readonly background: CvPdfBackground;
}

export const defaultCvPdfAppearance: CvPdfAppearance = {
  background: "white",
};

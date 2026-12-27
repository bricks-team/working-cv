import type { CvSectionId } from "./index";

export const cvDescriptionFormat = {
  profile: "markdown",
  positions: "markdown",
  educations: "markdown",
  projects: "markdown",
  certifications: null,
  awards: "markdown",
  papers: "plain",
  openSource: "markdown",
} as const satisfies Record<CvSectionId | "profile", "markdown" | "plain" | null>;

export type CvDescriptionSection = keyof typeof cvDescriptionFormat;

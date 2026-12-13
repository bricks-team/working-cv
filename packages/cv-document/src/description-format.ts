export const cvDescriptionFormat = {
  awards: "markdown",
  bio: "markdown",
  educations: "markdown",
  openSource: "markdown",
  papers: "plain",
  positions: "markdown",
  projects: "markdown",
} as const;

export type CvDescriptionId = keyof typeof cvDescriptionFormat;

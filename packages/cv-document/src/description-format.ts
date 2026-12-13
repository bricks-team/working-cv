export const cvRecognitionDescriptionFormat = {
  awards: "markdown",
  papers: "plain",
} as const satisfies Record<"awards" | "papers", "markdown" | "plain">;

export type CvRecognitionDescriptionId = keyof typeof cvRecognitionDescriptionFormat;

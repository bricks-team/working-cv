import { describe, expect, it } from "vitest";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { cvCompletionSteps, reviewCvPublication } from "./cv-review";

describe("publication review", () => {
  it("excludes hidden entries from the preview and change summary", () => {
    const published = createEmptyCvDocument();
    const draft = {
      ...published,
      projects: [{ id: "private", title: "Private client", showInCv: false }],
      projectOrder: ["private"],
    };
    const review = reviewCvPublication(draft, published);
    expect(review.document.projects).toEqual([]);
    expect(review.changedSections).toEqual([]);
    expect(review.hiddenCount).toBe(1);
  });

  it("identifies newly visible entries and order changes", () => {
    const published = {
      ...createEmptyCvDocument(),
      projects: [
        { id: "one", title: "One", showInCv: true },
        { id: "two", title: "Two", showInCv: true },
      ],
      projectOrder: ["one", "two"],
    };
    expect(
      reviewCvPublication({ ...published, projectOrder: ["two", "one"] }, published)
        .changedSections,
    ).toEqual(["projects"]);
    expect(
      reviewCvPublication({ ...published, profile: { displayName: "Ada" } }, published)
        .changedSections,
    ).toEqual(["profile"]);
  });

  it("only completes experience when there is a visible entry", () => {
    expect(
      cvCompletionSteps({
        ...createEmptyCvDocument(),
        profile: {
          displayName: "Ada",
          headline: "Engineer",
          links: [{ label: "Email", url: "mailto:ada@example.com" }],
        },
        projects: [{ id: "hidden", title: "Hidden", showInCv: false }],
      }),
    ).toEqual({ profile: true, experience: false, contact: true });
  });
});

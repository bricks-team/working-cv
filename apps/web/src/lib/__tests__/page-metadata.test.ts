import { describe, expect, it } from "vitest";
import { createPageHead } from "../page-metadata";

describe("createPageHead", () => {
  it("keeps route title, social metadata, and canonical URL aligned", () => {
    const head = createPageHead("Hak | working.cv", {
      description: "Public CV",
      pathname: "/lee",
    });

    expect(head.links).toContainEqual({ href: "https://www.working.cv/lee", rel: "canonical" });
    expect(head.meta).toEqual(
      expect.arrayContaining([
        { title: "Hak | working.cv" },
        { content: "Hak | working.cv", property: "og:title" },
        { content: "https://www.working.cv/lee", property: "og:url" },
      ]),
    );
  });
});

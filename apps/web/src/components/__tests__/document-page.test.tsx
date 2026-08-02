import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DocumentPage } from "../document-page";

describe("DocumentPage", () => {
  it("provides a bounded article with document spacing", () => {
    render(
      <DocumentPage>
        <h1>Terms</h1>
      </DocumentPage>,
    );

    expect(screen.getByRole("article")).toHaveClass("prose-article");
    expect(screen.getByRole("article").parentElement).toHaveClass("max-w-2xl", "py-16");
  });
});

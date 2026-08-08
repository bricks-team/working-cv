import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DocumentPage } from "../document-page";

describe("DocumentPage", () => {
  it("provides a bounded article with document spacing", () => {
    render(
      <DocumentPage
        markdown={"# Terms\n\n| Item | Value |\n| --- | --- |\n| Email | **support@working.cv** |"}
      />,
    );

    expect(screen.getByRole("article")).toHaveClass("prose-article");
    expect(screen.getByRole("article").parentElement).toHaveClass("max-w-2xl", "px-dimension-5");
    expect(screen.getByRole("heading", { level: 1, name: "Terms" })).toBeVisible();
    expect(screen.getByRole("table")).toBeVisible();
    expect(screen.getByText("support@working.cv").closest("strong")).not.toBeNull();
  });
});

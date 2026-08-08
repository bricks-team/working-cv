import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ResumeMarkdown } from "../resume-markdown";

describe("ResumeMarkdown", () => {
  it("renders emphasis, links, and authored line breaks without raw HTML", () => {
    const { container } = render(
      <ResumeMarkdown>
        {
          "Built **accessible workflows**\nAcross the product.\n\n[Portfolio](https://example.com) <script>alert(1)</script>"
        }
      </ResumeMarkdown>,
    );

    expect(screen.getByText("accessible workflows").tagName).toBe("STRONG");
    expect(screen.getByRole("link", { name: "Portfolio" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    expect(container.querySelector("[data-resume-markdown]")).toHaveClass("whitespace-pre-line");
    expect(container.querySelector("script")).not.toBeInTheDocument();
    expect(screen.getByText("alert(1)")).toBeVisible();
  });
});

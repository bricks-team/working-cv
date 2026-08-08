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
    expect(screen.getByText(/Built/).closest("p")).toBeInTheDocument();
    expect(container.querySelector("script")).not.toBeInTheDocument();
    expect(screen.getByText("alert(1)")).toBeVisible();
  });

  it("keeps a lead paragraph and its list in one compact semantic flow", () => {
    render(
      <ResumeMarkdown>
        {"Engineering\n- Built a web platform\n- Developed a design system\n- Created a CLI tool"}
      </ResumeMarkdown>,
    );

    const heading = screen.getByText("Engineering");
    const list = screen.getByRole("list");

    expect(heading.tagName).toBe("P");
    expect(heading.nextElementSibling).toBe(list);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });
});

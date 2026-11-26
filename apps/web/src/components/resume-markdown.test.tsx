import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ResumeMarkdown } from "./resume-markdown";

describe("ResumeMarkdown", () => {
  it("renders Markdown heading levels one through five and keeps the following list", () => {
    render(
      <ResumeMarkdown>
        {
          "# Project\n\n## Design system\n\n### Implementation\n- Built accessible components\n\n#### Accessibility\n\n##### Keyboard navigation"
        }
      </ResumeMarkdown>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Project" })).toBeVisible();
    expect(screen.getByRole("heading", { level: 2, name: "Design system" })).toBeVisible();
    expect(
      screen.getByRole("heading", { level: 3, name: "Implementation" }).nextElementSibling,
    ).toBe(screen.getByRole("list"));
    expect(screen.getByRole("heading", { level: 4, name: "Accessibility" })).toBeVisible();
    expect(screen.getByRole("heading", { level: 5, name: "Keyboard navigation" })).toBeVisible();
  });

  it("renders emphasis, links, code, and authored line breaks without raw HTML", () => {
    const { container } = render(
      <ResumeMarkdown>
        {
          "Built **accessible workflows** with `cocso-ui/react`\nAcross the product.\n\n[Portfolio](https://example.com) <code>raw HTML</code> <script>alert(1)</script>\n\n```\nconst value = 1;\n```"
        }
      </ResumeMarkdown>,
    );

    expect(screen.getByText("accessible workflows").tagName).toBe("STRONG");
    expect(screen.getByText("cocso-ui/react").tagName).toBe("CODE");
    expect(container.querySelector("pre > code")).toHaveTextContent("const value = 1;");
    expect(container.querySelectorAll("code")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Portfolio" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    expect(screen.getByText(/Built/).closest("p")).toBeInTheDocument();
    expect(container.querySelector("script")).not.toBeInTheDocument();
    expect(screen.getByText("raw HTML alert(1)")).toBeVisible();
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

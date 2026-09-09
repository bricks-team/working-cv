import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MainContent } from "./__root";

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => () => String(key),
    },
  ),
}));

describe("MainContent", () => {
  it("keeps the skip link and main landmark around fallback content", () => {
    render(
      <MainContent>
        <h1>Fallback content</h1>
      </MainContent>,
    );

    expect(screen.getByRole("link", { name: "accessibility_skip_to_content" })).toHaveAttribute(
      "href",
      "#main-content",
    );
    expect(screen.getByRole("main")).toContainElement(
      screen.getByRole("heading", { level: 1, name: "Fallback content" }),
    );
  });
});

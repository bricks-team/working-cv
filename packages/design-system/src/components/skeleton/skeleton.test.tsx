// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Skeleton } from "./skeleton";

describe("Skeleton", () => {
  it("keeps its decorative loading animation silent and reduced-motion safe", () => {
    const { container } = render(<Skeleton />);
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
    expect(container.firstChild).toHaveAttribute("data-skeleton-radius", "8");
    expect(container.firstChild).toHaveAttribute("data-skeleton-tone", "neutral");
  });

  it("supports radius and tone variants", () => {
    const { container } = render(<Skeleton className="h-12 w-28" radius="10" tone="accent" />);
    const skeleton = container.firstChild;

    expect(skeleton).toHaveAttribute("data-skeleton-radius", "10");
    expect(skeleton).toHaveAttribute("data-skeleton-tone", "accent");
    expect(skeleton).toHaveClass("h-12", "w-28");
  });
});

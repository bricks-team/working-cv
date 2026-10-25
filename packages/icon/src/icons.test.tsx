import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import * as icons from "@working-cv/icon";

describe("icon package", () => {
  it("hides unlabeled icons from the accessibility tree", () => {
    render(<icons.CheckIcon data-testid="check" />);

    expect(screen.getByTestId("check")).toHaveAttribute("aria-hidden", "true");
  });

  it("forwards accessible labels, dimensions, refs, and SVG props", () => {
    const ref = createRef<SVGSVGElement>();
    render(
      <icons.CheckIcon
        aria-label="Selected"
        data-state="checked"
        height={18}
        ref={ref}
        width={20}
      />,
    );

    const icon = screen.getByLabelText("Selected");
    expect(icon).toHaveAttribute("width", "20");
    expect(icon).toHaveAttribute("height", "18");
    expect(icon).toHaveAttribute("data-state", "checked");
    expect(icon).not.toHaveAttribute("aria-hidden", "true");
    expect(ref.current).toBe(icon);
  });
});

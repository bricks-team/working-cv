// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import * as icons from "..";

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

  it("exports the navigation and brand icons used by the application", () => {
    render(
      <>
        <icons.ChevronDownIcon aria-label="Open menu" />
        <icons.ChevronLeftIcon aria-label="Previous month" />
        <icons.ChevronRightIcon aria-label="Next month" />
        <icons.CircleQuestionMarkIcon aria-label="Help" />
        <icons.SchoolFilledIcon aria-label="Education" />
        <icons.AwardFilledIcon aria-label="Certifications" />
        <icons.PlugConnectedIcon aria-label="MCP connection" />
        <icons.WorkingCvWordmark aria-label="working.cv" />
      </>,
    );

    expect(screen.getByLabelText("Open menu")).toHaveAttribute("viewBox", "0 0 24 24");
    expect(screen.getByLabelText("Previous month")).toHaveAttribute("viewBox", "0 0 24 24");
    expect(screen.getByLabelText("Next month")).toHaveAttribute("viewBox", "0 0 24 24");
    expect(screen.getByLabelText("Help")).toHaveAttribute("viewBox", "0 0 24 24");
    expect(screen.getByLabelText("Education")).toHaveAttribute("viewBox", "0 0 24 24");
    expect(screen.getByLabelText("Certifications")).toHaveAttribute("viewBox", "0 0 24 24");
    expect(screen.getByLabelText("MCP connection")).toHaveAttribute("viewBox", "0 0 24 24");
    expect(screen.getByLabelText("working.cv")).toHaveAttribute("viewBox", "0 0 86 9");
  });
});

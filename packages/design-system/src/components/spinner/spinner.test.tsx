// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { createRef, type CSSProperties } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Spinner } from "./spinner";

describe("Spinner", () => {
  it("exposes a configurable loading status", () => {
    render(<Spinner label="Saving changes" />);

    const spinner = screen.getByRole("status", { name: "Saving changes" });
    expect(spinner).toBeInTheDocument();
    expect(spinner.tagName).toBe("OUTPUT");
    expect(spinner).toHaveAttribute("aria-atomic", "true");
    expect(spinner).toHaveAttribute("aria-live", "polite");
    expect(spinner).toHaveAttribute("data-spinner-size", "medium");
    expect(spinner.querySelectorAll("[aria-hidden='true']")).toHaveLength(8);
  });

  it("provides a reduced-motion pulse fallback", () => {
    render(<Spinner />);

    const spinner = screen.getByRole("status");
    expect(spinner.querySelector("[aria-hidden='true']")).toHaveAttribute(
      "class",
      expect.stringContaining("blade"),
    );
  });

  it("keeps the compact rendering box at cocso's geometry", () => {
    render(<Spinner data-testid="spinner" size="small" />);

    const spinner = screen.getByTestId("spinner");
    expect(spinner).toHaveStyle({ height: "12px", width: "12px" });
    expect(spinner).toHaveAttribute("data-spinner-size", "small");
    expect(spinner.querySelectorAll("[aria-hidden='true']")).toHaveLength(6);
  });

  it("does not override an explicit labelled-by accessible name", () => {
    render(
      <>
        <span id="loading-label">Uploading profile</span>
        <Spinner aria-labelledby="loading-label" />
      </>,
    );

    const spinner = screen.getByRole("status", { name: "Uploading profile" });
    expect(spinner).not.toHaveAttribute("aria-label");
    expect(spinner).toHaveAttribute("aria-labelledby", "loading-label");
  });

  it("supports an explicit aria-label while keeping the label fallback", () => {
    render(<Spinner aria-label="Uploading profile" label="Loading" />);

    expect(screen.getByRole("status", { name: "Uploading profile" })).toBeInTheDocument();
  });

  it("forwards a ref to the output element", () => {
    const ref = createRef<HTMLOutputElement>();

    render(<Spinner ref={ref} />);

    expect(ref.current).toBe(screen.getByRole("status"));
  });

  it.each([
    ["small", "12px", 6],
    ["medium", "16px", 8],
    ["large", "20px", 10],
  ] as const)("uses cocso geometry for %s", (size, output, blades) => {
    render(<Spinner data-testid="spinner" size={size} />);

    const spinner = screen.getByTestId("spinner");
    expect(spinner).toHaveStyle({ height: output, width: output });
    expect(spinner.querySelectorAll("[aria-hidden='true']")).toHaveLength(blades);
  });

  it("matches cocso's fixed 0.75-second blade phase offsets", () => {
    render(<Spinner data-testid="spinner" size="medium" />);

    const blades = screen.getByTestId("spinner").querySelectorAll("[aria-hidden='true']");

    expect(blades[0]).toHaveStyle({
      animationDelay: "-0.65625s",
    });
    expect(blades[blades.length - 1]).toHaveStyle({
      animationDelay: "0s",
    });
  });

  it("keeps cocso phase offsets when the duration is customized", () => {
    render(
      <Spinner
        data-testid="spinner"
        style={{ "--spinner-duration": "1s" } as CSSProperties}
        size="medium"
      />,
    );

    expect(screen.getByTestId("spinner")).toHaveStyle({ "--spinner-duration": "1s" });
    expect(screen.getByTestId("spinner").querySelector("[aria-hidden='true']")).toHaveStyle({
      animationDelay: "-0.65625s",
    });
  });

  it.each([
    "current",
    "primary",
    "secondary",
    "success",
    "error",
    "warning",
    "info",
    "white",
  ] as const)("supports the %s color variant", (variant) => {
    render(<Spinner data-testid="spinner" variant={variant} />);

    const classNameByVariant = {
      current: "text-current",
      primary: "text-foreground-brand",
      secondary: "text-foreground-muted",
      success: "text-foreground-success",
      error: "text-foreground-critical",
      warning: "text-foreground-warning",
      info: "text-foreground-info",
      white: "text-foreground-static-white",
    } as const;

    expect(screen.getByTestId("spinner")).toHaveClass(classNameByVariant[variant]);
  });
});

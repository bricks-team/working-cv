// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { Spinner } from "./spinner";

describe("Spinner", () => {
  it("announces a configurable loading status", () => {
    render(<Spinner label="Saving changes" />);

    const spinner = screen.getByRole("status", { name: "Saving changes" });
    expect(spinner).toHaveAttribute("aria-atomic", "true");
    expect(spinner).toHaveAttribute("aria-live", "polite");
  });

  it("preserves an explicit labelled-by accessible name", () => {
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

  it("forwards its output ref", () => {
    const ref = createRef<HTMLOutputElement>();
    render(<Spinner ref={ref} />);

    expect(ref.current).toBe(screen.getByRole("status"));
  });
});

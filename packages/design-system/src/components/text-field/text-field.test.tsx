// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Textarea } from "./textarea";
import { TextField } from "./text-field";

describe("TextField", () => {
  it("uses zoom-safe mobile text and compact desktop text for editable controls", () => {
    render(
      <>
        <TextField aria-label="Name" placeholder="Enter your name" />
        <Textarea aria-label="Biography" placeholder="Tell your story" />
      </>,
    );

    expect(screen.getByRole("textbox", { name: "Name" })).toHaveClass(
      "h-control-height-large",
      "px-dimension-3-5",
      "text-body",
      "sm:text-body-small",
      "leading-5",
      "font-normal",
      "placeholder:font-normal",
    );
    expect(screen.getByRole("textbox", { name: "Biography" })).toHaveClass(
      "min-h-[94px]",
      "px-dimension-3-5",
      "py-dimension-3",
      "text-body",
      "sm:text-body-small",
      "leading-5",
      "font-normal",
      "placeholder:font-normal",
    );
  });
});

// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Field } from "../field";
import { Combobox } from "./combobox";

describe("Combobox", () => {
  it("inherits field identity and form state", () => {
    const { container } = render(
      <Field.Root controlId="skills" disabled form="profile-form" invalid name="skills" required>
        <Field.Label>Skills</Field.Label>
        <Combobox.Root items={["React"]} multiple value={["React"]}>
          <Combobox.InputGroup>
            <Combobox.Input />
          </Combobox.InputGroup>
        </Combobox.Root>
      </Field.Root>,
    );

    const input = screen.getByRole("combobox", { name: "Skills" });
    expect(input).toHaveAttribute("id", "skills");
    expect(input).toBeDisabled();
    expect(input).toBeRequired();
    expect(input).toHaveAttribute("form", "profile-form");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveClass(
      "text-body",
      "sm:text-body-small",
      "font-normal",
      "placeholder:font-normal",
      "placeholder:text-foreground-placeholder",
    );
    expect(container.querySelector('input[name="skills"]')).toBeInTheDocument();
  });

  it("matches a standalone medium form control", () => {
    render(
      <Combobox.Root items={["React"]}>
        <Combobox.Input aria-label="Framework" standalone stretch />
      </Combobox.Root>,
    );

    expect(screen.getByRole("combobox", { name: "Framework" })).toHaveClass(
      "h-control-height-medium",
      "w-full",
      "rounded-control",
      "border-stroke-control",
      "bg-background-layer",
      "px-dimension-3",
    );
  });
});

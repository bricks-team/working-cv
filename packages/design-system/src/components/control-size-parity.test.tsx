// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import type { ControlSize } from "../recipes/button";
import { Button } from "./button";
import { Select } from "./select";
import { TextField } from "./text-field";

const sizeCases = [
  ["xsmall", "h-control-height-xsmall", ["text-body", "sm:text-caption", "sm:leading-4"]],
  ["small", "h-control-height-small", ["text-body", "sm:text-body-small", "leading-5"]],
  ["medium", "h-control-height-medium", ["text-body", "sm:text-body-small", "leading-5"]],
  ["large", "h-control-height-large", ["text-body", "sm:text-body-small", "leading-5"]],
  ["xlarge", "h-control-height-xlarge", ["text-body", "sm:text-body-small", "leading-5"]],
  ["xxlarge", "h-control-height-xxlarge", ["text-body", "sm:text-body-small", "leading-5"]],
] as const satisfies ReadonlyArray<readonly [ControlSize, string, readonly string[]]>;

it.each(sizeCases)(
  "uses the shared %s height and field typography across controls",
  (size, heightClassName, typographyClassNames) => {
    render(
      <>
        <TextField aria-label="Name" placeholder="Enter a name" size={size} />
        <Button size={size}>Save</Button>
        <Select.Root>
          <Select.Trigger aria-label="Role" size={size}>
            <Select.Value placeholder="Choose a role" />
          </Select.Trigger>
        </Select.Root>
      </>,
    );

    const textField = screen.getByRole("textbox", { name: "Name" });
    const select = screen.getByRole("combobox", { name: "Role" });
    expect(textField).toHaveClass(heightClassName, "font-normal", ...typographyClassNames);
    expect(screen.getByRole("button", { name: "Save" })).toHaveClass(heightClassName);
    expect(select).toHaveClass(
      heightClassName,
      "font-normal",
      "data-[placeholder]:font-normal",
      "data-[placeholder]:text-foreground-placeholder",
      ...typographyClassNames,
    );
  },
);

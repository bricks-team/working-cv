// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import type { ControlSize } from "../recipes/button";
import { Button } from "./button";
import { Select } from "./select";
import { TextField } from "./text-field";

const sizeCases = [
  ["xsmall", "h-control-height-xsmall"],
  ["small", "h-control-height-small"],
  ["medium", "h-control-height-medium"],
  ["large", "h-control-height-large"],
  ["xlarge", "h-control-height-xlarge"],
  ["xxlarge", "h-control-height-xxlarge"],
] as const satisfies ReadonlyArray<readonly [ControlSize, string]>;

it.each(sizeCases)("uses the shared %s height across controls", (size, heightClassName) => {
  render(
    <>
      <TextField aria-label="Name" size={size} />
      <Button size={size}>Save</Button>
      <Select.Root>
        <Select.Trigger aria-label="Role" size={size}>
          <Select.Value placeholder="Choose a role" />
        </Select.Trigger>
      </Select.Root>
    </>,
  );

  expect(screen.getByRole("textbox", { name: "Name" })).toHaveClass(heightClassName);
  expect(screen.getByRole("button", { name: "Save" })).toHaveClass(heightClassName);
  expect(screen.getByRole("combobox", { name: "Role" })).toHaveClass(heightClassName);
});

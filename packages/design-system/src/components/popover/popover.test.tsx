// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Popover } from "./popover";

describe("Popover", () => {
  it("opens an accessible floating surface on the component layer", async () => {
    const user = userEvent.setup();
    render(
      <Popover.Root>
        <Popover.Trigger>Show details</Popover.Trigger>
        <Popover.Content aria-label="Details">
          <Popover.Title>Details</Popover.Title>
          <Popover.Description>More information</Popover.Description>
        </Popover.Content>
      </Popover.Root>,
    );

    const trigger = screen.getByRole("button", { name: "Show details" });
    await user.click(trigger);

    const content = await screen.findByRole("dialog", { name: "Details" });
    expect(content).toHaveAccessibleDescription("More information");
    expect(content.parentElement).toHaveClass("z-dropdown");

    await user.click(trigger);
    expect(screen.queryByRole("dialog", { name: "Details" })).not.toBeInTheDocument();
  });
});

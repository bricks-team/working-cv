// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Tooltip } from "./tooltip";

describe("Tooltip", () => {
  it("describes its trigger while visible", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip.Provider delay={0}>
        <Tooltip.Root>
          <Tooltip.Trigger>Details</Tooltip.Trigger>
          <Tooltip.Content>More information</Tooltip.Content>
        </Tooltip.Root>
      </Tooltip.Provider>,
    );
    const trigger = screen.getByRole("button", { name: "Details" });
    await user.hover(trigger);
    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip).toHaveAttribute("id");
    expect(tooltip.parentElement).toHaveClass("z-overlay");
    expect(trigger).toHaveAttribute("aria-describedby", tooltip.id);
    expect(trigger).toHaveAccessibleDescription("More information");
  });

  it("preserves caller descriptions alongside its own", async () => {
    const user = userEvent.setup();
    render(
      <>
        <p id="helper">Use this action to learn more.</p>
        <Tooltip.Provider delay={0}>
          <Tooltip.Root>
            <Tooltip.Trigger aria-describedby="helper">Details</Tooltip.Trigger>
            <Tooltip.Content>More information</Tooltip.Content>
          </Tooltip.Root>
        </Tooltip.Provider>
      </>,
    );

    const trigger = screen.getByRole("button", { name: "Details" });
    await user.hover(trigger);
    const tooltip = await screen.findByRole("tooltip");

    expect(trigger).toHaveAttribute("aria-describedby", `helper ${tooltip.id}`);
    expect(trigger).toHaveAccessibleDescription("Use this action to learn more. More information");
  });
});

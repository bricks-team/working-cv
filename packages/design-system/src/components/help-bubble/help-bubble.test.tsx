// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { HelpBubble } from "./help-bubble";

describe("HelpBubble", () => {
  it("opens from hover and click", async () => {
    const user = userEvent.setup();
    render(
      <HelpBubble.Root>
        <HelpBubble.Trigger delay={0} openOnHover>
          Formatting help
        </HelpBubble.Trigger>
        <HelpBubble.Content>Supports Markdown formatting.</HelpBubble.Content>
      </HelpBubble.Root>,
    );

    const trigger = screen.getByRole("button", { name: "Formatting help" });
    await user.hover(trigger);
    expect(await screen.findByRole("dialog")).toHaveAccessibleName("Supports Markdown formatting.");

    await user.unhover(trigger);
    await user.click(trigger);
    expect(await screen.findByRole("dialog")).toBeVisible();
  });

  it("shows an arrow by default and allows an arrowless surface", async () => {
    const { rerender } = render(
      <HelpBubble.Root defaultOpen>
        <HelpBubble.Trigger>Help</HelpBubble.Trigger>
        <HelpBubble.Content>Default arrow</HelpBubble.Content>
      </HelpBubble.Root>,
    );

    expect(await screen.findByRole("dialog")).toContainElement(
      document.querySelector("[data-help-bubble-arrow]"),
    );

    rerender(
      <HelpBubble.Root defaultOpen>
        <HelpBubble.Trigger>Help</HelpBubble.Trigger>
        <HelpBubble.Content arrow={false}>No arrow</HelpBubble.Content>
      </HelpBubble.Root>,
    );

    expect(document.querySelector("[data-help-bubble-arrow]")).not.toBeInTheDocument();
  });
});

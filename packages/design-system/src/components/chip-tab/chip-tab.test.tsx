// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ChipTab } from "./chip-tab";

function renderTabs(onValueChange = vi.fn()) {
  render(
    <ChipTab.Root defaultValue="7" onValueChange={onValueChange}>
      <ChipTab.List aria-label="Time range">
        <ChipTab.Trigger value="1">Today</ChipTab.Trigger>
        <ChipTab.Trigger value="7">Last 7 days</ChipTab.Trigger>
        <ChipTab.Trigger value="30">Last 30 days</ChipTab.Trigger>
      </ChipTab.List>
    </ChipTab.Root>,
  );
  return onValueChange;
}

describe("ChipTab", () => {
  it("marks only the selected chip as the current tab", () => {
    renderTabs();

    expect(screen.getByRole("tablist", { name: "Time range" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Last 7 days" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "Today" })).toHaveAttribute("aria-selected", "false");
  });

  it("keeps a single tab stop so arrow keys move focus between chips", async () => {
    const user = userEvent.setup();
    renderTabs();

    expect(screen.getByRole("tab", { name: "Last 7 days" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: "Today" })).toHaveAttribute("tabindex", "-1");

    await user.tab();
    expect(screen.getByRole("tab", { name: "Last 7 days" })).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Last 30 days" })).toHaveFocus();

    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Today" })).toHaveFocus();
  });

  it("reports the chosen chip when it is clicked", async () => {
    const user = userEvent.setup();
    const onValueChange = renderTabs();

    await user.click(screen.getByRole("tab", { name: "Today" }));

    expect(onValueChange).toHaveBeenCalledWith("1", expect.anything());
  });
});

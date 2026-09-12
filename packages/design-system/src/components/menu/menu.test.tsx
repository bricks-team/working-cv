// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Menu } from "./menu";

describe("Menu", () => {
  it("shows a busy spinner while menu content is loading", async () => {
    const user = userEvent.setup();
    render(
      <Menu.Root>
        <Menu.Trigger>Account</Menu.Trigger>
        <Menu.Content loading loadingLabel="Loading account actions">
          <Menu.Item>Profile</Menu.Item>
        </Menu.Content>
      </Menu.Root>,
    );

    await user.click(screen.getByRole("button", { name: "Account" }));

    const menu = await screen.findByRole("menu");
    expect(menu).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByRole("menuitem", { name: "Profile" })).not.toBeInTheDocument();
  });

  it("supports keyboard navigation and selection", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <Menu.Root>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Content>
          <Menu.Item>Archive</Menu.Item>
          <Menu.Item onClick={onSelect}>Duplicate</Menu.Item>
        </Menu.Content>
      </Menu.Root>,
    );
    const trigger = screen.getByRole("button", { name: "Actions" });
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    await screen.findByRole("menu");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onSelect).toHaveBeenCalledOnce();
    expect(trigger).toHaveFocus();
  });

  it("provides accessible checkbox and radio item compositions", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <Menu.Root>
        <Menu.Trigger>Preferences</Menu.Trigger>
        <Menu.Content>
          <Menu.Group>
            <Menu.GroupLabel>Visibility</Menu.GroupLabel>
            <Menu.CheckboxItem checked onCheckedChange={onCheckedChange}>
              Show completed
            </Menu.CheckboxItem>
          </Menu.Group>
          <Menu.Separator />
          <Menu.RadioGroup defaultValue="recent">
            <Menu.RadioItem value="recent">Most recent</Menu.RadioItem>
            <Menu.RadioItem disabled value="manual">
              Manual
            </Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Root>,
    );

    const trigger = screen.getByRole("button", { name: "Preferences" });
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    await screen.findByRole("menu");
    const checkboxItem = screen.getByRole("menuitemcheckbox", { name: "Show completed" });
    const selectedRadioItem = screen.getByRole("menuitemradio", { name: "Most recent" });

    expect(checkboxItem).toBeChecked();
    expect(checkboxItem.querySelector("[data-menu-indicator]")).toBeInTheDocument();
    expect(selectedRadioItem).toBeChecked();
    expect(selectedRadioItem.querySelector("[data-menu-indicator]")).toBeInTheDocument();
    expect(screen.getByRole("menuitemradio", { name: "Manual" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    await user.click(checkboxItem);
    expect(onCheckedChange).toHaveBeenCalledWith(false, expect.anything());
  });
});

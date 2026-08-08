// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Menu } from "./menu";

describe("Menu", () => {
  it("keeps menu labels regular and supporting labels compact", async () => {
    const user = userEvent.setup();
    render(
      <Menu.Root>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Content>
          <Menu.Group>
            <Menu.GroupLabel>Manage</Menu.GroupLabel>
            <Menu.Item prefix={<span data-testid="archive-prefix">A</span>}>Archive</Menu.Item>
          </Menu.Group>
        </Menu.Content>
      </Menu.Root>,
    );

    const trigger = screen.getByRole("button", { name: "Actions" });
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    await screen.findByRole("menu");

    expect(screen.getByText("Manage")).toHaveClass("text-body-small", "font-normal");
    expect(screen.getByRole("menuitem", { name: "Archive" })).toHaveClass(
      "text-body-small",
      "font-normal",
      "min-h-control-height-medium",
      "px-dimension-3",
      "py-dimension-2",
    );
    expect(screen.getByTestId("archive-prefix").parentElement).toHaveClass(
      "text-foreground-neutral",
    );
  });

  it("can match menu content width to its reference", async () => {
    const user = userEvent.setup();
    render(
      <Menu.Root>
        <Menu.Trigger>Account</Menu.Trigger>
        <Menu.Content matchReferenceWidth>
          <Menu.Item>Profile</Menu.Item>
        </Menu.Content>
      </Menu.Root>,
    );

    await user.click(screen.getByRole("button", { name: "Account" }));

    const menu = await screen.findByRole("menu");
    expect(menu).toHaveClass("min-w-[var(--anchor-width)]");
    expect(menu).toHaveClass("w-60", "max-h-[30rem]", "overflow-y-auto");
    expect(menu.parentElement).toHaveClass("z-dropdown");
  });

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
    expect(menu.querySelector("[aria-hidden='true']")).toHaveAttribute(
      "class",
      expect.stringContaining("spinner"),
    );
    expect(menu.querySelector("[aria-hidden='true']")?.parentElement).toHaveClass(
      "min-h-control-height-medium",
    );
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

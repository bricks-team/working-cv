// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { Menu } from "../menu";
import { Popover } from "../popover";
import { Select } from "../select";
import { Tooltip } from "../tooltip";
import { Dialog } from "./dialog";

function ClosingDialog() {
  const [open, setOpen] = useState(true);
  return (
    <Dialog.Root onOpenChange={setOpen} open={open}>
      <Dialog.Content>
        <Dialog.Title>Viewport guard</Dialog.Title>
        <Dialog.Close>Close viewport guard</Dialog.Close>
      </Dialog.Content>
    </Dialog.Root>
  );
}

describe("Dialog", () => {
  it("restores the horizontal viewport offset when it closes", async () => {
    render(<ClosingDialog />);
    document.documentElement.scrollLeft = 15;

    await userEvent.click(screen.getByRole("button", { name: "Close viewport guard" }));

    expect(document.documentElement.scrollLeft).toBe(0);
  });

  it("shows the header divider only after the body scrolls", () => {
    render(
      <Dialog.Root open>
        <Dialog.Content>
          <Dialog.Header data-testid="dialog-header">
            <Dialog.Title>Scrollable dialog</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body data-testid="dialog-body">Content</Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>,
    );

    const header = screen.getByTestId("dialog-header");
    const body = screen.getByTestId("dialog-body");
    expect(header).not.toHaveAttribute("data-scrolled");

    Object.defineProperty(body, "scrollTop", { configurable: true, value: 1 });
    fireEvent.scroll(body);
    expect(header).toHaveAttribute("data-scrolled", "");

    Object.defineProperty(body, "scrollTop", { configurable: true, value: 0 });
    fireEvent.scroll(body);
    expect(header).not.toHaveAttribute("data-scrolled");
  });

  it("provides an accessible default close control", async () => {
    const user = userEvent.setup();
    render(
      <Dialog.Root>
        <Dialog.Trigger>Open settings</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>Settings</Dialog.Title>
          <Dialog.Close />
        </Dialog.Content>
      </Dialog.Root>,
    );

    await user.click(screen.getByRole("button", { name: "Open settings" }));
    expect(screen.getByRole("button", { name: "Close" })).toBeVisible();
  });

  it("raises each nested dialog and its floating content", () => {
    render(
      <Dialog.Root open>
        <Dialog.Content>
          <Dialog.Title>Outer dialog</Dialog.Title>
          <Dialog.Root open>
            <Dialog.Content>
              <Dialog.Title>Inner dialog</Dialog.Title>
            </Dialog.Content>
          </Dialog.Root>
        </Dialog.Content>
      </Dialog.Root>,
    );

    const dialogs = screen.getAllByRole("dialog", { hidden: true });
    expect(dialogs.map((dialog) => dialog.style.zIndex)).toEqual([
      "calc(var(--z-modal) + 0 * var(--z-index-dialog-layer-step))",
      "calc(var(--z-modal) + 1 * var(--z-index-dialog-layer-step))",
    ]);
  });

  it("keeps menus above deeply nested dialogs", async () => {
    render(
      <Dialog.Root open>
        <Dialog.Content>
          <Dialog.Title>First dialog</Dialog.Title>
          <Dialog.Root open>
            <Dialog.Content>
              <Dialog.Title>Second dialog</Dialog.Title>
              <Dialog.Root open>
                <Dialog.Content>
                  <Dialog.Title>Third dialog</Dialog.Title>
                  <Menu.Root open>
                    <Menu.Trigger>Open menu</Menu.Trigger>
                    <Menu.Content data-testid="nested-menu">
                      <Menu.Item>Menu item</Menu.Item>
                    </Menu.Content>
                  </Menu.Root>
                </Dialog.Content>
              </Dialog.Root>
            </Dialog.Content>
          </Dialog.Root>
        </Dialog.Content>
      </Dialog.Root>,
    );

    const menu = screen.getByTestId("nested-menu");
    expect(
      menu
        .closest("[data-base-ui-portal]")
        ?.parentElement?.style.getPropertyValue("--z-index-dropdown"),
    ).toBe("calc(calc(var(--z-modal) + 2 * var(--z-index-dialog-layer-step)) + 1)");
  });

  it("keeps tooltips above the dialog surface", () => {
    render(
      <Dialog.Root open>
        <Dialog.Content>
          <Dialog.Title>Settings</Dialog.Title>
          <Tooltip.Root open>
            <Tooltip.Trigger>More information</Tooltip.Trigger>
            <Tooltip.Content>Additional details</Tooltip.Content>
          </Tooltip.Root>
        </Dialog.Content>
      </Dialog.Root>,
    );

    const tooltip = screen.getByRole("tooltip");
    expect(
      tooltip
        .closest("[data-base-ui-portal]")
        ?.parentElement?.style.getPropertyValue("--z-index-overlay"),
    ).toBe("calc(calc(var(--z-modal) + 0 * var(--z-index-dialog-layer-step)) + 1)");
  });

  it("keeps popovers and selects above the dialog surface", () => {
    render(
      <Dialog.Root open>
        <Dialog.Content>
          <Dialog.Title>Settings</Dialog.Title>
          <Popover.Root open>
            <Popover.Trigger>Show help</Popover.Trigger>
            <Popover.Content aria-label="Help">Help content</Popover.Content>
          </Popover.Root>
          <Select.Root open defaultValue="one">
            <Select.Trigger aria-label="Choice">
              <Select.Value />
            </Select.Trigger>
            <Select.Portal>
              <Select.Positioner>
                <Select.Popup>
                  <Select.Item value="one">One</Select.Item>
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
        </Dialog.Content>
      </Dialog.Root>,
    );

    const popover = screen.getByRole("dialog", { name: "Help" });
    const listbox = screen.getByRole("listbox");
    expect(
      popover
        .closest("[data-base-ui-portal]")
        ?.parentElement?.style.getPropertyValue("--z-index-dropdown"),
    ).toBe("calc(calc(var(--z-modal) + 0 * var(--z-index-dialog-layer-step)) + 1)");
    expect(
      listbox
        .closest("[data-base-ui-portal]")
        ?.parentElement?.style.getPropertyValue("--z-index-dropdown"),
    ).toBe("calc(calc(var(--z-modal) + 0 * var(--z-index-dialog-layer-step)) + 1)");
  });

  it("owns one overlay composition and restores focus after it closes", async () => {
    const user = userEvent.setup();
    render(
      <Dialog.Root>
        <Dialog.Trigger>Open</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>Preferences</Dialog.Title>
          <Dialog.Close>Close</Dialog.Close>
        </Dialog.Content>
      </Dialog.Root>,
    );
    const trigger = screen.getByRole("button", { name: "Open" });
    await user.click(trigger);
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Preferences");
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(trigger).toHaveFocus();
  });
});

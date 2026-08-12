// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { BriefcaseFilledIcon, CheckIcon } from "@working-cv/icon";
import { Field } from "../field";
import { Select } from "./index";

function SelectFixture({ required = false }: { required?: boolean }) {
  return (
    <Select.Root name="role" required={required} defaultValue="engineer">
      <Select.Trigger aria-label="Role">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="engineer">Engineer</Select.Item>
            <Select.Item value="designer">Designer</Select.Item>
            <Select.Item disabled value="founder">
              Founder
            </Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

function RequiredSelectForm({ onSubmit }: { onSubmit: () => void }) {
  return (
    <form onSubmit={onSubmit}>
      <Select.Root name="role" required>
        <Select.Trigger aria-label="Role">
          <Select.Value placeholder="Choose a role" />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              <Select.Item value="engineer">Engineer</Select.Item>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <button type="submit">Submit</button>
    </form>
  );
}

describe("Select", () => {
  it("uses the parent field control id for the trigger when no explicit id is provided", () => {
    render(
      <Field.Root controlId="role">
        <Field.Label>Role</Field.Label>
        <Select.Root>
          <Select.Trigger>
            <Select.Value placeholder="Choose a role" />
          </Select.Trigger>
        </Select.Root>
      </Field.Root>,
    );

    expect(screen.getByRole("combobox", { name: "Role" })).toHaveAttribute("id", "role");
  });

  it("opens from the trigger and changes the selected value", async () => {
    const user = userEvent.setup();
    render(<SelectFixture />);

    const trigger = screen.getByRole("combobox", { name: "Role" });
    expect(trigger).toHaveClass(
      "text-body",
      "sm:text-body-small",
      "leading-5",
      "font-normal",
      "h-control-height-medium",
      "pl-dimension-3",
      "pr-dimension-8",
      "focus-visible:ring-focus-ring-color",
      "ease-easing-standard",
    );
    await user.click(trigger);
    expect(await screen.findByRole("listbox")).toHaveClass("text-body", "sm:text-body-small");
    const option = await screen.findByRole("option", { name: "Designer" });
    expect(option).toHaveClass("text-body", "sm:text-body-small", "font-normal");
    await user.click(option);

    expect(trigger).toHaveTextContent("designer");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("uses the same weight and muted color contract for placeholder text", () => {
    render(
      <Select.Root>
        <Select.Trigger aria-label="Role" size="small">
          <Select.Value placeholder="Choose a role" />
        </Select.Trigger>
      </Select.Root>,
    );

    expect(screen.getByRole("combobox", { name: "Role" })).toHaveClass(
      "text-body",
      "sm:text-body-small",
      "font-normal",
      "data-[placeholder]:font-normal",
      "data-[placeholder]:text-foreground-placeholder",
    );
  });

  it("exposes focus state while open and prevents disabled option selection", async () => {
    const user = userEvent.setup();
    render(<SelectFixture />);

    const trigger = screen.getByRole("combobox", { name: "Role" });
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    const listbox = await screen.findByRole("listbox");

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAttribute("aria-controls", listbox.id);
    expect(screen.getByRole("option", { name: "Engineer" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("option", { name: "Founder" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    await user.click(screen.getByRole("option", { name: "Founder" }));

    expect(trigger).toHaveTextContent("engineer");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  it("bounds the popup to the viewport and trigger width", async () => {
    const user = userEvent.setup();
    render(<SelectFixture />);

    await user.click(screen.getByRole("combobox", { name: "Role" }));

    expect(await screen.findByRole("listbox")).toHaveClass(
      "min-w-[var(--anchor-width)]",
      "max-h-[min(var(--available-height),30rem)]",
      "overflow-y-auto",
      "overscroll-contain",
    );
  });

  it("visually separates labeled option groups", async () => {
    const user = userEvent.setup();
    render(
      <Select.Root>
        <Select.Trigger aria-label="Role">
          <Select.Value placeholder="Choose a role" />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              <Select.Group>
                <Select.GroupLabel>Individual contributor</Select.GroupLabel>
                <Select.Item value="engineer">Engineer</Select.Item>
              </Select.Group>
              <Select.Group>
                <Select.GroupLabel>Leadership</Select.GroupLabel>
                <Select.Item value="manager">Manager</Select.Item>
              </Select.Group>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>,
    );

    await user.click(screen.getByRole("combobox", { name: "Role" }));

    expect(screen.getByText("Individual contributor")).toHaveClass("text-caption");
    expect(screen.getByText("Leadership").parentElement).toHaveClass(
      "[&+&]:border-stroke-neutral-weak",
    );
  });

  it("renders prefix icon inside the trigger when provided", () => {
    render(
      <Select.Root>
        <Select.Trigger prefix={<BriefcaseFilledIcon />} aria-label="Role">
          <Select.Value placeholder="Choose a role" />
        </Select.Trigger>
      </Select.Root>,
    );

    const trigger = screen.getByRole("combobox", { name: "Role" });
    const prefixIcon = trigger.querySelector("[data-button-icon]");
    expect(prefixIcon).not.toBeNull();
    expect(prefixIcon?.tagName).toBe("SPAN");
  });

  it("renders trigger without prefix when prop is omitted", () => {
    render(
      <Select.Root>
        <Select.Trigger aria-label="Role">
          <Select.Value placeholder="Choose a role" />
        </Select.Trigger>
      </Select.Root>,
    );

    const trigger = screen.getByRole("combobox", { name: "Role" });
    expect(trigger.querySelector("[data-button-icon]")).toBeNull();
  });

  it("keeps the suffix icon fixed outside the selected value flow", () => {
    render(
      <Select.Root defaultValue="engineer">
        <Select.Trigger aria-label="Role">
          <Select.Value />
          <Select.Icon data-testid="select-icon">
            <CheckIcon />
          </Select.Icon>
        </Select.Trigger>
      </Select.Root>,
    );

    expect(screen.getByTestId("select-icon")).toHaveClass(
      "pointer-events-none",
      "absolute",
      "right-dimension-3",
      "shrink-0",
    );
  });

  it("renders item prefix and suffix icons when provided", async () => {
    const user = userEvent.setup();
    render(
      <Select.Root>
        <Select.Trigger aria-label="Status">
          <Select.Value placeholder="Choose" />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              <Select.Item prefix={<BriefcaseFilledIcon />} suffix={<CheckIcon />} value="active">
                Active
              </Select.Item>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>,
    );

    await user.click(screen.getByRole("combobox", { name: "Status" }));
    const option = await screen.findByRole("option", { name: "Active" });
    expect(option.querySelector(".ml-auto")).not.toBeNull();
  });

  it("propagates required state to its form control", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const { container } = render(<SelectFixture required />);

    expect(container.querySelector('input[name="role"]')).toBeRequired();

    const { container: requiredFormContainer } = render(<RequiredSelectForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(requiredFormContainer.querySelector('input[name="role"]')).toBeInvalid();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

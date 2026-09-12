// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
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
    await user.click(trigger);
    const option = await screen.findByRole("option", { name: "Designer" });
    await user.click(option);

    expect(trigger).toHaveTextContent("designer");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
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

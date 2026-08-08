// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { Field } from "@working-cv/design-system";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TagPickerField } from "../tag-picker-field";

afterEach(() => cleanup());

function expectNoDuplicateIds(container: HTMLElement) {
  const ids = Array.from(container.querySelectorAll<HTMLElement>("[id]"), (element) => element.id);
  expect(ids).toHaveLength(new Set(ids).size);
}

function ControlledTagPickerField({
  candidates = ["React", "Relay", "TypeScript"],
  initialValue = [],
  onValueChange = vi.fn(),
}: {
  candidates?: string[];
  initialValue?: string[];
  onValueChange?: (value: string[]) => void;
}) {
  const [value, setValue] = useState(initialValue);

  return (
    <TagPickerField
      ariaLabel="Skills"
      candidates={candidates}
      onValueChange={(nextValue) => {
        onValueChange(nextValue);
        setValue(nextValue);
      }}
      placeholder="Add a skill"
      value={value}
    />
  );
}

describe("TagPickerField", () => {
  it("uses one searchable control with the parent field identity", () => {
    const { container } = render(
      <Field.Root controlId="skills">
        <Field.Label>Skills</Field.Label>
        <ControlledTagPickerField />
      </Field.Root>,
    );

    const input = screen.getByRole("combobox", { name: "Skills" });

    expect(input).toHaveAttribute("id", "skills");
    expect(input).toHaveAttribute("placeholder", "Add a skill");
    expectNoDuplicateIds(container);
  });

  it("inherits parent field state and form ownership", () => {
    const { container } = render(
      <Field.Root
        controlId="skills"
        disabled
        form="profile-form"
        invalid
        name="profileSkills"
        required
      >
        <Field.Label>Skills</Field.Label>
        <ControlledTagPickerField />
      </Field.Root>,
    );

    const input = screen.getByRole("combobox", { name: "Skills" });
    expect(input).toBeDisabled();
    expect(input).toBeRequired();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("form", "profile-form");
    expect(container.querySelectorAll('[id="skills"]')).toHaveLength(1);
  });

  it("focuses the representative candidate select from the parent label", async () => {
    const user = userEvent.setup();
    render(
      <Field.Root controlId="skills">
        <Field.Label>Skills</Field.Label>
        <ControlledTagPickerField />
      </Field.Root>,
    );

    await user.click(screen.getByText("Skills"));

    expect(screen.getByRole("combobox", { name: "Skills" })).toHaveFocus();
  });

  it("adds a candidate and removes selected values from suggestions", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ControlledTagPickerField initialValue={["React"]} onValueChange={onValueChange} />);

    await user.click(screen.getByRole("combobox", { name: "Skills" }));

    expect(screen.queryByRole("option", { name: "React" })).not.toBeInTheDocument();
    await user.click(await screen.findByRole("option", { name: "Relay" }));

    expect(onValueChange).toHaveBeenLastCalledWith(["React", "Relay"]);
    const removeButton = screen.getByRole("button", { name: "Remove Relay" });
    expect(removeButton).toBeInTheDocument();
    expect(removeButton.parentElement).toHaveClass(
      "h-dimension-7",
      "rounded-control-small",
      "bg-background-neutral-weak",
    );
  });

  it("displays localized candidate labels while preserving stable values", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <TagPickerField
        ariaLabel="Skills"
        candidates={[{ label: "리서치", value: "preset:research" }]}
        onValueChange={onValueChange}
        placeholder="기술 추가"
        value={[]}
      />,
    );

    await user.click(screen.getByRole("combobox", { name: "Skills" }));
    await user.click(await screen.findByRole("option", { name: "리서치" }));

    expect(onValueChange).toHaveBeenCalledWith(["preset:research"]);
  });

  it("adds a custom value with Enter", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ControlledTagPickerField onValueChange={onValueChange} />);

    await user.type(screen.getByRole("combobox", { name: "Skills" }), "GraphQL{Enter}");

    expect(onValueChange).toHaveBeenLastCalledWith(["GraphQL"]);
    expect(screen.getByRole("button", { name: "Remove GraphQL" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Skills" })).toHaveValue("");
  });

  it("offers the typed custom value in the same suggestion list", async () => {
    const user = userEvent.setup();
    render(<ControlledTagPickerField />);

    await user.type(screen.getByRole("combobox", { name: "Skills" }), "Mentoring");

    expect(screen.getByRole("option", { name: 'Add "Mentoring"' })).toBeInTheDocument();
  });

  it("adds a custom value with comma", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ControlledTagPickerField onValueChange={onValueChange} />);

    await user.type(screen.getByRole("combobox", { name: "Skills" }), "Design,");

    expect(onValueChange).toHaveBeenLastCalledWith(["Design"]);
    expect(screen.getByRole("button", { name: "Remove Design" })).toBeInTheDocument();
  });

  it("trims custom values and ignores empty submissions", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ControlledTagPickerField onValueChange={onValueChange} />);

    await user.type(screen.getByRole("combobox", { name: "Skills" }), "  Accessibility  {Enter}");
    await user.type(screen.getByRole("combobox", { name: "Skills" }), "   {Enter}");

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith(["Accessibility"]);
  });

  it("prevents duplicate custom values", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ControlledTagPickerField initialValue={["React"]} onValueChange={onValueChange} />);

    await user.type(screen.getByRole("combobox", { name: "Skills" }), " React {Enter}");

    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getAllByRole("button", { name: "Remove React" })).toHaveLength(1);
  });

  it("removes a chip through its remove button", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <ControlledTagPickerField initialValue={["React", "Relay"]} onValueChange={onValueChange} />,
    );

    await user.click(screen.getByRole("button", { name: "Remove React" }));

    expect(onValueChange).toHaveBeenLastCalledWith(["Relay"]);
    expect(screen.queryByRole("button", { name: "Remove React" })).not.toBeInTheDocument();
  });

  it("removes the last chip with Backspace from an empty input", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <ControlledTagPickerField initialValue={["React", "Relay"]} onValueChange={onValueChange} />,
    );

    await user.click(screen.getByRole("combobox", { name: "Skills" }));
    await user.keyboard("{Backspace}");

    expect(onValueChange).toHaveBeenLastCalledWith(["React"]);
    expect(screen.queryByRole("button", { name: "Remove Relay" })).not.toBeInTheDocument();
  });

  it("preserves callback order across candidate, custom, and removal changes", async () => {
    const user = userEvent.setup();
    const calls: string[][] = [];
    render(<ControlledTagPickerField onValueChange={(value) => calls.push(value)} />);

    await user.click(screen.getByRole("combobox", { name: "Skills" }));
    await user.click(await screen.findByRole("option", { name: "Relay" }));
    await user.type(screen.getByRole("combobox", { name: "Skills" }), "GraphQL{Enter}");
    await user.click(screen.getByRole("button", { name: "Remove Relay" }));

    expect(calls).toEqual([["Relay"], ["Relay", "GraphQL"], ["GraphQL"]]);
  });
});

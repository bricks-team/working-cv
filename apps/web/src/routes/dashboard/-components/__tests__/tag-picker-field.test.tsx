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
  it("uses the parent field id for the candidate select and a distinct id for the custom input", () => {
    const { container } = render(
      <Field.Root controlId="skills">
        <Field.Label>Skills</Field.Label>
        <ControlledTagPickerField />
      </Field.Root>,
    );

    const candidateSelect = screen.getByRole("combobox", { name: "Skills" });
    const customInput = screen.getByPlaceholderText("Add a skill");

    expect(candidateSelect).toHaveAttribute("id", "skills");
    expect(customInput).toHaveAttribute("id");
    expect(customInput).not.toHaveAttribute("id", "skills");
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

    const candidateSelect = screen.getByRole("combobox", { name: "Skills" });
    const customInput = screen.getByPlaceholderText("Add a skill");
    const selectInput = container.querySelector<HTMLInputElement>(
      'input[name="profileSkills"]:not([type="text"])',
    );

    expect(candidateSelect).toBeDisabled();
    expect(candidateSelect).toHaveAttribute("aria-invalid", "true");
    expect(selectInput).toBeRequired();
    expect(selectInput).toHaveAttribute("form", "profile-form");
    expect(customInput).toBeDisabled();
    expect(customInput).toBeRequired();
    expect(customInput).toHaveAttribute("aria-invalid", "true");
    expect(customInput).toHaveAttribute("form", "profile-form");
    expect(customInput).toHaveAttribute("name", "profileSkills");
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

    expect(screen.getByRole("listbox")).toHaveFocus();
  });

  it("adds a selected candidate and hides already selected candidates", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ControlledTagPickerField initialValue={["React"]} onValueChange={onValueChange} />);

    await user.click(screen.getByRole("combobox", { name: "Skills" }));

    expect(screen.queryByRole("option", { name: "React" })).not.toBeInTheDocument();
    await user.click(await screen.findByRole("option", { name: "Relay" }));

    expect(onValueChange).toHaveBeenLastCalledWith(["React", "Relay"]);
    expect(screen.getByRole("button", { name: "Remove Relay" })).toBeInTheDocument();
  });

  it("adds a custom value with Enter", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ControlledTagPickerField onValueChange={onValueChange} />);

    await user.type(screen.getByRole("textbox", { name: "Skills" }), "GraphQL{Enter}");

    expect(onValueChange).toHaveBeenLastCalledWith(["GraphQL"]);
    expect(screen.getByRole("button", { name: "Remove GraphQL" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Skills" })).toHaveValue("");
  });

  it("names the custom add action from the semantic field label", async () => {
    render(<ControlledTagPickerField />);

    expect(screen.getByRole("button", { name: "Add Skills" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add a skill" })).not.toBeInTheDocument();
  });

  it("adds a custom value with comma", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ControlledTagPickerField onValueChange={onValueChange} />);

    await user.type(screen.getByRole("textbox", { name: "Skills" }), "Design,");

    expect(onValueChange).toHaveBeenLastCalledWith(["Design"]);
    expect(screen.getByRole("button", { name: "Remove Design" })).toBeInTheDocument();
  });

  it("trims custom values and ignores empty submissions", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ControlledTagPickerField onValueChange={onValueChange} />);

    await user.type(screen.getByRole("textbox", { name: "Skills" }), "  Accessibility  {Enter}");
    await user.type(screen.getByRole("textbox", { name: "Skills" }), "   {Enter}");

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith(["Accessibility"]);
  });

  it("prevents duplicate custom values", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ControlledTagPickerField initialValue={["React"]} onValueChange={onValueChange} />);

    await user.type(screen.getByRole("textbox", { name: "Skills" }), " React {Enter}");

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

  it("preserves callback order across candidate, custom, and removal changes", async () => {
    const user = userEvent.setup();
    const calls: string[][] = [];
    render(<ControlledTagPickerField onValueChange={(value) => calls.push(value)} />);

    await user.click(screen.getByRole("combobox", { name: "Skills" }));
    await user.click(await screen.findByRole("option", { name: "Relay" }));
    await user.type(screen.getByRole("textbox", { name: "Skills" }), "GraphQL{Enter}");
    await user.click(screen.getByRole("button", { name: "Remove Relay" }));

    expect(calls).toEqual([["Relay"], ["Relay", "GraphQL"], ["GraphQL"]]);
  });
});

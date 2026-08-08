// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Textarea, TextField } from "../text-field";
import { Field } from "./index";
import { Checkbox } from "../checkbox";
import { RadioGroup } from "../radio-group";
import { Select } from "../select";
import { Switch } from "../switch";

describe("Field", () => {
  it("keeps compact controls zoom-safe on mobile without changing their height", () => {
    render(
      <>
        <TextField aria-label="Name" size="small" />
        <Textarea aria-label="Biography" />
      </>,
    );

    expect(screen.getByRole("textbox", { name: "Name" })).toHaveClass(
      "text-body",
      "sm:text-body-small",
      "leading-5",
      "h-control-height-small",
    );
    expect(screen.getByRole("textbox", { name: "Biography" })).toHaveClass(
      "text-body",
      "sm:text-body-small",
    );
  });

  it("connects one control to its label, description, and error", () => {
    render(
      <Field.Root invalid required>
        <Field.Label>Email</Field.Label>
        <TextField />
        <Field.Description>Work address</Field.Description>
        <Field.Error>Invalid address</Field.Error>
      </Field.Root>,
    );

    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toBeRequired();
    expect(input).toHaveAccessibleDescription("Work address Invalid address");
    expect(screen.getByText("Email")).toHaveClass("text-body-small", "font-medium");
    expect(screen.getByText("Work address")).toHaveClass("text-caption", "font-normal");
    expect(screen.getByText("Invalid address")).toHaveClass("text-caption", "font-normal");
    expect(screen.getByText("Invalid address")).toHaveAttribute("role", "alert");
  });

  it("separates the label header from supporting field feedback", () => {
    render(
      <Field.Root invalid>
        <Field.Header>
          <Field.Label>Username</Field.Label>
        </Field.Header>
        <TextField />
        <Field.Footer>
          <Field.Description>Visible in your public address.</Field.Description>
          <Field.Error>Choose a different username.</Field.Error>
        </Field.Footer>
      </Field.Root>,
    );

    expect(screen.getByText("Username").parentElement).toHaveClass("px-dimension-0-5");
    expect(screen.getByText("Username").parentElement?.parentElement).toHaveClass(
      "gap-dimension-2",
    );
    expect(screen.getByText("Username").parentElement?.parentElement).toHaveClass("w-full");
    expect(screen.getByText("Visible in your public address.").parentElement).toHaveClass(
      "px-dimension-0-5",
    );
    expect(screen.getByText("Choose a different username.").parentElement).toHaveStyle({
      gap: "var(--dimension-2)",
    });
  });

  it("connects a textarea through the same field contract", () => {
    render(
      <Field.Root required>
        <Field.Label>Biography</Field.Label>
        <Textarea />
        <Field.Description>Introduce yourself</Field.Description>
      </Field.Root>,
    );

    expect(screen.getByRole("textbox", { name: "Biography" })).toBeRequired();
    expect(screen.getByRole("textbox", { name: "Biography" })).toHaveAccessibleDescription(
      "Introduce yourself",
    );
  });

  it("exposes disabled state on text controls", () => {
    render(
      <>
        <TextField aria-label="Name" disabled />
        <Textarea aria-label="Biography" disabled />
      </>,
    );

    expect(screen.getByRole("textbox", { name: "Name" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Biography" })).toBeDisabled();
  });

  it("propagates required state to checkbox, radio group, switch, and select controls", () => {
    render(
      <>
        <Field.Root required>
          <Field.Label>Terms</Field.Label>
          <Checkbox />
        </Field.Root>
        <Field.Root required>
          <Field.Label>Plan</Field.Label>
          <RadioGroup.Root>
            <RadioGroup.Item label="Pro" value="pro" />
          </RadioGroup.Root>
        </Field.Root>
        <Field.Root required>
          <Field.Label>Alerts</Field.Label>
          <Switch />
        </Field.Root>
        <Field.Root required>
          <Field.Label>Role</Field.Label>
          <Select.Root name="role">
            <Select.Trigger>
              <Select.Value />
            </Select.Trigger>
          </Select.Root>
        </Field.Root>
      </>,
    );

    expect(screen.getByRole("checkbox", { name: "Terms" })).toBeRequired();
    expect(screen.getByRole("radiogroup", { name: "Plan" })).toBeRequired();
    expect(screen.getByRole("switch", { name: "Alerts" })).toHaveAttribute("aria-required", "true");
    expect(document.querySelector('input[name="role"]')).toBeRequired();
  });

  it("keeps the error alert role when callers pass a different role", () => {
    render(
      <Field.Root invalid>
        <Field.Error role="status">Invalid</Field.Error>
      </Field.Root>,
    );
    expect(screen.getByText("Invalid")).toHaveAttribute("role", "alert");
  });

  it("does not render an error message for a valid field", () => {
    render(
      <Field.Root>
        <Field.Label>Email</Field.Label>
        <TextField />
        <Field.Error>Invalid address</Field.Error>
      </Field.Root>,
    );

    expect(screen.queryByText("Invalid address")).not.toBeInTheDocument();
  });

  it("keeps standalone text fields independent from the representative field control", () => {
    render(
      <Field.Root>
        <Field.Label>Search</Field.Label>
        <TextField standalone />
        <Field.Description>Search by name.</Field.Description>
      </Field.Root>,
    );

    const input = screen.getByRole("textbox");
    const label = screen.getByText("Search");
    expect(input).toHaveAttribute("id");
    expect(label).toHaveAttribute("for");
    expect(input).not.toHaveAttribute("id", label.getAttribute("for"));
  });
});

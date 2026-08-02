// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { RadioGroup, Radiomark } from "./index";

describe("RadioGroup", () => {
  it("moves selection with arrow keys", async () => {
    const user = userEvent.setup();
    render(
      <RadioGroup.Root defaultValue="one" aria-label="Priority">
        <RadioGroup.Item label="One" value="one" />
        <RadioGroup.Item label="Two" value="two" />
      </RadioGroup.Root>,
    );

    const one = screen.getByRole("radio", { name: "One" });
    expect(
      screen.getByText("One").closest("label")?.querySelector("[aria-hidden=true]"),
    ).toHaveClass("size-dimension-5");
    expect(one.parentElement?.parentElement).toHaveClass("gap-dimension-1");
    expect(screen.getByText("One").closest("label")).toHaveClass("text-label", "font-medium");
    one.focus();
    await user.keyboard("{ArrowRight}");

    expect(screen.getByRole("radio", { name: "Two" })).toBeChecked();
    expect(one).not.toBeChecked();
  });

  it("keeps marks decorative", () => {
    render(<Radiomark aria-hidden={false} data-testid="mark" />);

    expect(screen.getByTestId("mark")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("mark")).toHaveClass(
      "duration-fast",
      "ease-easing-standard",
      "motion-reduce:transition-none",
    );
  });

  it("supports composed item labels", () => {
    render(
      <RadioGroup.Root aria-label="Priority">
        <RadioGroup.Item label={<span>High priority</span>} value="high" />
      </RadioGroup.Root>,
    );

    expect(screen.getByRole("radio", { name: "High priority" })).toBeInTheDocument();
  });

  it("exposes disabled radio semantics", () => {
    render(
      <RadioGroup.Root aria-label="Priority">
        <RadioGroup.Item disabled label="Unavailable" value="unavailable" />
      </RadioGroup.Root>,
    );

    expect(screen.getByRole("radio", { name: "Unavailable" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});

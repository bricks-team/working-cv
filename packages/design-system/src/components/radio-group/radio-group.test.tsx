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
    one.focus();
    await user.keyboard("{ArrowRight}");

    expect(screen.getByRole("radio", { name: "Two" })).toBeChecked();
    expect(one).not.toBeChecked();
  });

  it("keeps marks decorative", () => {
    render(<Radiomark aria-hidden={false} data-testid="mark" />);

    expect(screen.getByTestId("mark")).toHaveAttribute("aria-hidden", "true");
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

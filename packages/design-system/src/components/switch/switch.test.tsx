import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Switch } from "./index";

describe("Switch", () => {
  it.each(["start", "end"] as const)("associates a %s label with the switch", (labelPosition) => {
    render(<Switch label="Updates" labelPosition={labelPosition} />);

    expect(screen.getByRole("switch", { name: "Updates" })).toBeInTheDocument();
  });

  it("toggles through the switch role", async () => {
    const user = userEvent.setup();
    render(<Switch label="Updates" />);

    const control = screen.getByRole("switch", { name: "Updates" });
    expect(control).not.toBeChecked();
    await user.click(control);
    expect(control).toBeChecked();
  });

  it("supports composed label content", () => {
    render(<Switch label={<span>Receive email updates</span>} />);

    expect(screen.getByRole("switch", { name: "Receive email updates" })).toBeInTheDocument();
  });

  it("exposes disabled semantics", () => {
    render(<Switch disabled label="Updates" />);

    expect(screen.getByRole("switch", { name: "Updates" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});

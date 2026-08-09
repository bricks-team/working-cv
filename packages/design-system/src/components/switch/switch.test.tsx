// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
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

  it("keeps compact switch labels at 14px medium text", () => {
    render(<Switch size="small" label="Updates" />);

    expect(screen.getByText("Updates").closest("label")).toHaveClass(
      "text-body-small",
      "font-medium",
      "gap-dimension-1-5",
    );
  });

  it.each([
    ["medium", "gap-dimension-2"],
    ["large", "gap-dimension-2-5"],
  ] as const)("uses the %s label gap", (size, gapClassName) => {
    render(<Switch label="Updates" size={size} />);

    expect(screen.getByText("Updates").closest("label")).toHaveClass(gapClassName);
  });

  it("uses the large control geometry for publication settings", () => {
    render(<Switch aria-label="Public profile" size="large" />);

    expect(screen.getByRole("switch", { name: "Public profile" })).toHaveClass("h-8", "w-[52px]");
  });

  it("supports composed label content", () => {
    render(<Switch label={<span>Receive email updates</span>} />);

    expect(screen.getByRole("switch", { name: "Receive email updates" })).toBeInTheDocument();
  });

  it("does not reserve label spacing when composed without a label", () => {
    const { container } = render(<Switch aria-label="Public profile" />);

    expect(container.querySelectorAll("label > span")).toHaveLength(1);
  });

  it("exposes disabled semantics and dims its label", () => {
    render(<Switch disabled label="Updates" />);

    expect(screen.getByRole("switch", { name: "Updates" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByText("Updates").closest("label")).toHaveClass(
      "has-[[data-disabled]]:opacity-40",
    );
  });
});

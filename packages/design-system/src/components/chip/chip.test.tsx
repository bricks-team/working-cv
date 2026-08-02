// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Chip } from "./index";

describe("Chip", () => {
  it("toggles a selectable chip without nesting controls", async () => {
    const user = userEvent.setup();
    render(
      <Chip.Toggle>
        <Chip.Label>Remote</Chip.Label>
      </Chip.Toggle>,
    );

    await user.click(screen.getByText("Remote"));

    const chip = screen.getByRole("checkbox", { name: "Remote" });
    expect(chip).toBeChecked();
    expect(screen.getByText("Remote").querySelector("button, input")).not.toBeInTheDocument();
  });

  it("supports controlled state notifications", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <Chip.Toggle checked={false} onCheckedChange={onCheckedChange}>
        <Chip.Label>Remote</Chip.Label>
      </Chip.Toggle>,
    );

    await user.click(screen.getByRole("checkbox", { name: "Remote" }));

    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.any(Object));
    expect(screen.getByRole("checkbox", { name: "Remote" })).not.toBeChecked();
  });

  it("renders navigation chips as links", () => {
    render(
      <Chip.Button nativeButton={false} render={<a href="https://example.com" />} role="link">
        <Chip.Label>Portfolio</Chip.Label>
      </Chip.Button>,
    );

    expect(screen.getByRole("link", { name: "Portfolio" })).toHaveAttribute(
      "href",
      "https://example.com",
    );
    expect(screen.getByRole("link", { name: "Portfolio" })).toHaveClass("ease-easing-standard");
  });

  it("supports a compact size", () => {
    render(
      <Chip.Button size="small">
        <Chip.Label>TypeScript</Chip.Label>
      </Chip.Button>,
    );

    expect(screen.getByRole("button", { name: "TypeScript" })).toHaveClass("h-dimension-8");
  });

  it("supports keyboard selection in a radio group", async () => {
    const user = userEvent.setup();
    render(
      <Chip.RadioRoot defaultValue="remote">
        <Chip.RadioItem value="remote">
          <Chip.Label>Remote</Chip.Label>
        </Chip.RadioItem>
        <Chip.RadioItem value="office">
          <Chip.Label>Office</Chip.Label>
        </Chip.RadioItem>
      </Chip.RadioRoot>,
    );

    await user.click(screen.getByRole("radio", { name: "Remote" }));
    await user.keyboard("{ArrowRight}");

    expect(screen.getByRole("radio", { name: "Office" })).toBeChecked();
  });
});

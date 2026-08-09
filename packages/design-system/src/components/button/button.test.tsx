// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { PlusIcon } from "@working-cv/icon";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button, IconButton } from "./index";

describe("Button", () => {
  it("prevents duplicate activation while loading", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        <Button.Label>Save</Button.Label>
      </Button>,
    );

    await user.click(screen.getByRole("button", { name: "Save" }));

    const button = screen.getByRole("button", { name: "Save" });
    expect(onClick).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button.querySelector("output")).toBeInTheDocument();
  });

  it("preserves native link semantics", () => {
    render(<Button.Link render={<a href="/docs" />}>Read docs</Button.Link>);

    expect(screen.getByRole("link", { name: "Read docs" })).toHaveAttribute("href", "/docs");
    expect(screen.queryByRole("button", { name: "Read docs" })).not.toBeInTheDocument();
  });

  it("keeps link icon slots decorative", () => {
    render(
      <Button.Link prefix={<PlusIcon />} render={<a href="/create" />} suffix="⌘" weight="semibold">
        Create
      </Button.Link>,
    );

    const link = screen.getByRole("link", { name: "Create" });
    expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("⌘")).toHaveAttribute("aria-hidden", "true");
  });

  it("keeps icon slots decorative and requires icon-only names", () => {
    render(
      <Button>
        <Button.Prefix aria-hidden={false}>+</Button.Prefix>
        <Button.Label>Save</Button.Label>
      </Button>,
    );
    expect(screen.getByText("+")).toHaveAttribute("aria-hidden", "true");
    expect(() => render(<IconButton icon={<PlusIcon />} />)).toThrow(/accessible name/i);
  });

  it("supports direct prefix and suffix props", () => {
    render(
      <Button prefix={<PlusIcon />} suffix="⌘">
        Save
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Save" });
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("⌘")).toHaveAttribute("aria-hidden", "true");
  });

  it("requires an accessible name for svg-only actions", () => {
    render(
      <Button aria-label="Add" shape="circle" svgOnly weight="semibold">
        <PlusIcon />
      </Button>,
    );

    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
  });
});

describe("IconButton", () => {
  it("exposes its accessible name while hiding the icon", () => {
    render(<IconButton aria-label="Add item" icon={<PlusIcon />} />);

    const button = screen.getByRole("button", { name: "Add item" });
    expect(button).toBeInTheDocument();
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});

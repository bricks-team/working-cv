// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { PlusIcon } from "@working-cv/icon";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button, IconButton } from "./index";

afterEach(() => vi.unstubAllEnvs());

describe("Button", () => {
  it("uses medium weight for action labels", () => {
    render(
      <Button>
        <Button.Label>Save</Button.Label>
      </Button>,
    );

    expect(screen.getByRole("button", { name: "Save" })).toHaveClass(
      "font-medium",
      "text-body-small",
      "leading-5",
      "rounded-control",
      "px-dimension-3",
    );
  });

  it.each([
    ["xsmall", "px-dimension-2"],
    ["small", "px-dimension-2-5"],
    ["medium", "px-dimension-3"],
    ["large", "px-dimension-3-5"],
    ["xlarge", "px-dimension-4"],
    ["xxlarge", "px-dimension-5"],
  ] as const)("uses consistent inline padding for %s actions", (size, paddingClassName) => {
    render(<Button size={size}>Save</Button>);

    expect(screen.getByRole("button", { name: "Save" })).toHaveClass(
      paddingClassName,
      "active:scale-[0.96]",
      "data-[pressed]:scale-[0.96]",
    );
  });

  it("centers its content by default", () => {
    render(<Button>Save</Button>);

    expect(screen.getByRole("button", { name: "Save" })).toHaveClass(
      "items-center",
      "justify-center",
    );
  });

  it("uses the shared form surface without action-button movement", () => {
    render(<Button variant="control">Choose date</Button>);

    expect(screen.getByRole("button", { name: "Choose date" })).toHaveClass(
      "border-stroke-control",
      "bg-background-layer",
      "focus-visible:border-stroke-focus",
      "active:scale-100",
      "data-[pressed]:scale-100",
    );
  });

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
    expect(button.querySelector("output")).toHaveStyle({ height: "12px", width: "12px" });
    expect(button.querySelector("output")).not.toHaveStyle({ borderWidth: "var(--dimension-0-5)" });
  });

  it("preserves native link semantics", () => {
    render(<Button.Link render={<a href="/docs" />}>Read docs</Button.Link>);

    expect(screen.getByRole("link", { name: "Read docs" })).toHaveAttribute("href", "/docs");
    expect(screen.queryByRole("button", { name: "Read docs" })).not.toBeInTheDocument();
  });

  it("supports rounded links and larger control sizes", () => {
    render(
      <Button.Link render={<a href="/start" />} shape="rounded" size="large">
        Get started
      </Button.Link>,
    );

    expect(screen.getByRole("link", { name: "Get started" })).toHaveClass(
      "rounded-pill",
      "h-control-height-large",
    );
  });

  it("keeps link actions aligned with button slots and weights", () => {
    render(
      <Button.Link prefix={<PlusIcon />} render={<a href="/create" />} suffix="⌘" weight="semibold">
        Create
      </Button.Link>,
    );

    const link = screen.getByRole("link", { name: "Create" });
    expect(link).toHaveClass("font-semibold", "items-center", "justify-center");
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

  it("supports shape, weight, and svg-only props", () => {
    render(
      <Button aria-label="Add" shape="circle" svgOnly weight="semibold">
        <PlusIcon />
      </Button>,
    );

    expect(screen.getByRole("button", { name: "Add" })).toHaveClass(
      "rounded-pill",
      "aspect-square",
      "font-semibold",
    );
  });
});

describe("IconButton", () => {
  it("exposes its accessible name while hiding the icon", () => {
    render(<IconButton aria-label="Add item" icon={<PlusIcon />} />);

    const button = screen.getByRole("button", { name: "Add item" });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass(
      "h-control-height-medium",
      "w-control-height-medium",
      "aspect-square",
      "px-0",
    );
    expect(button).not.toHaveClass("min-h-dimension-11", "min-w-dimension-11");
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("applies shape and weight props to icon actions", () => {
    render(
      <IconButton aria-label="Add item" icon={<PlusIcon />} shape="circle" weight="semibold" />,
    );

    expect(screen.getByRole("button", { name: "Add item" })).toHaveClass(
      "rounded-pill",
      "font-semibold",
    );
  });
});

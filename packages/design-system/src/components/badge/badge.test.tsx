// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Badge } from "./index";

afterEach(() => vi.unstubAllEnvs());

describe("Badge", () => {
  it("exposes metadata without an interactive role", () => {
    render(<Badge>New</Badge>);

    expect(screen.getByText("New")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("preserves valid presentational attributes", () => {
    render(
      <Badge aria-label="Status: new" className="custom" style={{ opacity: 0.5 }} title="New item">
        New
      </Badge>,
    );

    expect(screen.getByLabelText("Status: new")).toHaveAttribute("title", "New item");
    expect(screen.getByLabelText("Status: new")).toHaveClass("custom");
    expect(screen.getByLabelText("Status: new")).toHaveStyle({ opacity: "0.5" });
  });

  it("supports a compact size for dense metadata", () => {
    render(<Badge size="small">TypeScript</Badge>);

    expect(screen.getByText("TypeScript")).toHaveClass(
      "min-h-dimension-5",
      "rounded-control-small",
    );
  });

  it("diagnoses interactive props outside production", () => {
    const interactiveProps: ComponentProps<"span"> = {
      onClick: vi.fn(),
      role: "button",
      tabIndex: 0,
    };

    expect(() => render(<Badge {...interactiveProps}>New</Badge>)).toThrow(/non-interactive/i);
  });

  it("strips interactive props in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const onClick = vi.fn();
    const interactiveProps: ComponentProps<"span"> = { onClick, role: "button", tabIndex: 0 };
    render(<Badge {...interactiveProps}>New</Badge>);

    const badge = screen.getByText("New");
    badge.click();
    expect(badge).not.toHaveAttribute("role");
    expect(badge).not.toHaveAttribute("tabindex");
    expect(onClick).not.toHaveBeenCalled();
  });
});

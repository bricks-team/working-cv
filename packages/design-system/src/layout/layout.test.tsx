// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { Box, Divider } from "./index";

describe("layout primitives", () => {
  it("forwards refs and caller-owned DOM props", () => {
    const ref = createRef<HTMLAnchorElement>();
    render(<Box as="a" href="/profile" ref={ref} data-testid="profile-link" />);

    expect(ref.current).toHaveAttribute("href", "/profile");
    expect(ref.current).toBe(document.querySelector('[data-testid="profile-link"]'));
  });

  it("keeps non-native dividers semantically exposed", () => {
    render(<Divider as="div" orientation="vertical" data-testid="divider" />);

    expect(screen.getByRole("separator")).toBe(screen.getByTestId("divider"));
    expect(screen.getByTestId("divider")).toHaveAttribute("aria-orientation", "vertical");
  });
});

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "../theme-provider";

const matchMedia = vi.fn(() => ({
  addEventListener: vi.fn(),
  matches: false,
  removeEventListener: vi.fn(),
}));

vi.stubGlobal("matchMedia", matchMedia);

describe("ThemeProvider", () => {
  it("applies the persisted theme before the first paint", () => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: { getItem: () => "dark" },
    });
    render(
      <ThemeProvider>
        <span>Application</span>
      </ThemeProvider>,
    );

    expect(screen.getByText("Application")).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
  });
});

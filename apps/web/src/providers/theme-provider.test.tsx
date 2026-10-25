import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "./theme-provider";

const matchMedia = vi.fn(() => ({
  addEventListener: vi.fn(),
  matches: false,
  removeEventListener: vi.fn(),
}));

beforeEach(() => vi.stubGlobal("matchMedia", matchMedia));

afterEach(() => {
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.style.colorScheme = "";
  document.documentElement.style.backgroundColor = "";
});

describe("ThemeProvider", () => {
  it("applies the persisted theme and clears interim bootstrap background", () => {
    vi.stubGlobal("localStorage", { getItem: () => "dark" });
    document.documentElement.style.backgroundColor = "oklch(0.1 0 none)";

    render(
      <ThemeProvider>
        <span>Application</span>
      </ThemeProvider>,
    );

    expect(screen.getByText("Application")).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(document.documentElement.style.backgroundColor).toBe("");
  });

  it("follows the OS preference when storage is unset", () => {
    vi.stubGlobal("localStorage", { getItem: () => null });
    matchMedia.mockReturnValue({
      addEventListener: vi.fn(),
      matches: true,
      removeEventListener: vi.fn(),
    });

    render(
      <ThemeProvider>
        <span>Application</span>
      </ThemeProvider>,
    );

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
  });
});

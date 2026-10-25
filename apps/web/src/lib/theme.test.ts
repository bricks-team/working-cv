import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { getThemeBootstrapScript, readThemePreference, resolveTheme } from "./theme";

describe("theme resolution", () => {
  it("treats missing and unknown storage values as system preference", () => {
    expect(readThemePreference(null)).toBe("system");
    expect(readThemePreference("auto")).toBe("system");
    expect(readThemePreference("dark")).toBe("dark");
    expect(readThemePreference("system")).toBe("system");
  });

  it("resolves system preference from the OS media query", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  const createBrowser = (stored: string | null, prefersDark: boolean) => ({
    localStorage: { getItem: vi.fn(() => stored) },
    window: { matchMedia: vi.fn(() => ({ matches: prefersDark })) },
    document: {
      documentElement: {
        dataset: { theme: "initial" },
        style: { colorScheme: "initial", backgroundColor: "initial" },
      },
    },
  });

  it.each([
    { stored: null, prefersDark: false, theme: "light", background: "oklch(1 0 none)" },
    { stored: null, prefersDark: true, theme: "dark", background: "oklch(0.1 0 none)" },
    { stored: "unknown", prefersDark: true, theme: "dark", background: "oklch(0.1 0 none)" },
    { stored: "system", prefersDark: false, theme: "light", background: "oklch(1 0 none)" },
    { stored: "system", prefersDark: true, theme: "dark", background: "oklch(0.1 0 none)" },
    { stored: "light", prefersDark: true, theme: "light", background: "oklch(1 0 none)" },
    { stored: "dark", prefersDark: false, theme: "dark", background: "oklch(0.1 0 none)" },
  ])(
    "applies the pre-paint theme for $stored with OS dark=$prefersDark",
    ({ stored, prefersDark, theme, background }) => {
      const browser = createBrowser(stored, prefersDark);
      runInNewContext(getThemeBootstrapScript(), browser);
      expect(browser.localStorage.getItem).toHaveBeenCalledWith("theme");
      expect(browser.window.matchMedia).toHaveBeenCalledWith("(prefers-color-scheme: dark)");
      expect(browser.document.documentElement).toEqual({
        dataset: { theme },
        style: { colorScheme: theme, backgroundColor: background },
      });
    },
  );

  it("reads a custom storage key without interpreting its contents as script", () => {
    const storageKey = 'theme";throw new Error("injected");\\';
    const browser = createBrowser("dark", false);
    expect(() => runInNewContext(getThemeBootstrapScript(storageKey), browser)).not.toThrow();
    expect(browser.localStorage.getItem).toHaveBeenCalledWith(storageKey);
    expect(browser.document.documentElement.dataset.theme).toBe("dark");
  });

  it("leaves the initial document readable when storage access fails", () => {
    const browser = createBrowser("dark", true);
    browser.localStorage.getItem.mockImplementation(() => {
      throw new Error("Storage is unavailable");
    });
    expect(() => runInNewContext(getThemeBootstrapScript(), browser)).not.toThrow();
    expect(browser.document.documentElement).toEqual({
      dataset: { theme: "initial" },
      style: { colorScheme: "initial", backgroundColor: "initial" },
    });
  });
});

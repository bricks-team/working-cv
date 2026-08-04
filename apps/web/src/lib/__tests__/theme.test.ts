import { describe, expect, it } from "vitest";
import {
  getThemeBootstrapScript,
  readThemePreference,
  resolveTheme,
  THEME_BOOTSTRAP_BACKGROUNDS,
  THEME_STORAGE_KEY,
} from "../theme";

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

  it("emits a blocking bootstrap script that mirrors resolution before paint", () => {
    const script = getThemeBootstrapScript();

    expect(script).toContain(THEME_STORAGE_KEY);
    expect(script).toContain("dataset.theme");
    expect(script).toContain("colorScheme");
    expect(script).toContain(THEME_BOOTSTRAP_BACKGROUNDS.dark);
    expect(script).toContain("prefers-color-scheme: dark");
  });
});

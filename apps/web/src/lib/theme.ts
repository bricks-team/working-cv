export const THEME_STORAGE_KEY = "theme";

type ThemePreference = "light" | "dark" | "system";
type ResolvedTheme = "light" | "dark";

export const THEME_BOOTSTRAP_BACKGROUNDS = {
  dark: "oklch(0.1 0 none)",
  light: "oklch(1 0 none)",
} as const;

export function readThemePreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
}

export function resolveTheme(preference: ThemePreference, prefersDark: boolean): ResolvedTheme {
  if (preference === "system") {
    return prefersDark ? "dark" : "light";
  }
  return preference;
}

export function applyResolvedTheme(theme: ResolvedTheme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  root.style.backgroundColor = "";
}

export function getThemeBootstrapScript(storageKey: string = THEME_STORAGE_KEY): string {
  return `(function () {
    try {
      let theme;
      try {
        theme = localStorage.getItem(${JSON.stringify(storageKey)});
      } catch {
        theme = null;
      }
      if (theme !== "light" && theme !== "dark") {
        theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      }
      const root = document.documentElement;
      root.dataset.theme = theme;
      root.style.colorScheme = theme;
      root.style.backgroundColor = theme === "dark"
        ? ${JSON.stringify(THEME_BOOTSTRAP_BACKGROUNDS.dark)}
        : ${JSON.stringify(THEME_BOOTSTRAP_BACKGROUNDS.light)};
    } catch {}
  })();`;
}

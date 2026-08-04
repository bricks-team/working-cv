export const THEME_STORAGE_KEY = "theme";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

/** Approximate canvas fills used before design-system CSS loads (matches dark `background-layer`). */
export const THEME_BOOTSTRAP_BACKGROUNDS = {
  dark: "oklch(0.145 0 none)",
  light: "oklch(1 0 none)",
} as const;

export function readThemePreference(stored: string | null): ThemePreference {
  return stored === "light" || stored === "dark" || stored === "system" ? stored : "system";
}

export function resolveTheme(preference: ThemePreference, prefersDark: boolean): ResolvedTheme {
  if (preference === "system") {
    return prefersDark ? "dark" : "light";
  }
  return preference;
}

export function applyResolvedTheme(
  theme: ResolvedTheme,
  options?: { interimBackground?: boolean },
) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  if (options?.interimBackground) {
    root.style.backgroundColor = THEME_BOOTSTRAP_BACKGROUNDS[theme];
  }
}

/**
 * Synchronous head bootstrap for Vite CSR. Injected into `index.html` so `data-theme` is set
 * before first paint. TanStack Start/SSR apps should prefer `ScriptOnce` with this same body.
 */
export function getThemeBootstrapScript(storageKey: string = THEME_STORAGE_KEY): string {
  const key = JSON.stringify(storageKey);
  const lightBg = JSON.stringify(THEME_BOOTSTRAP_BACKGROUNDS.light);
  const darkBg = JSON.stringify(THEME_BOOTSTRAP_BACKGROUNDS.dark);

  return `(function(){try{var stored=localStorage.getItem(${key});var preference=stored==="light"||stored==="dark"||stored==="system"?stored:"system";var prefersDark=window.matchMedia("(prefers-color-scheme: dark)").matches;var theme=preference==="system"?(prefersDark?"dark":"light"):preference;var root=document.documentElement;root.dataset.theme=theme;root.style.colorScheme=theme;root.style.backgroundColor=theme==="dark"?${darkBg}:${lightBg};}catch(e){}})();`;
}

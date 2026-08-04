import type { ReactNode } from "react";
import { useLayoutEffect } from "react";
import {
  applyResolvedTheme,
  readThemePreference,
  resolveTheme,
  THEME_STORAGE_KEY,
} from "~/lib/theme";

export function ThemeProvider({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    const preference = readThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      applyResolvedTheme(resolveTheme(preference, media.matches));
      document.documentElement.style.backgroundColor = "";
    };

    applyTheme();
    if (preference === "system") {
      media.addEventListener("change", applyTheme);
      return () => media.removeEventListener("change", applyTheme);
    }
  }, []);

  return children;
}

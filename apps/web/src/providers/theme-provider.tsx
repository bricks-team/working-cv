import type { ReactNode } from "react";
import { useLayoutEffect } from "react";
import { applyResolvedTheme, readThemePreference, resolveTheme } from "~/lib/theme";

export function ThemeProvider({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    const preference = readThemePreference();
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      applyResolvedTheme(resolveTheme(preference, media.matches));
    };

    applyTheme();
    if (preference === "system") {
      media.addEventListener("change", applyTheme);
      return () => media.removeEventListener("change", applyTheme);
    }
  }, []);

  return children;
}

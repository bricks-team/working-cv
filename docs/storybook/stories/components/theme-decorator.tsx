import type { Decorator } from "@storybook/react";
import { useEffect } from "react";

export const ThemeDecorator: Decorator = (Story, ctx) => {
  useEffect(() => {
    const theme = ctx.parameters.theme ?? "light";
    document.documentElement.setAttribute("data-theme", theme);
    return () => document.documentElement.removeAttribute("data-theme");
  }, [ctx.parameters.theme]);

  return (
    <Box
      style={{
        minHeight: "100vh",
        padding: "var(--dimension-6)",
        background: "var(--background-layer)",
        color: "var(--foreground-neutral)",
      }}
    >
      <Story />
    </Box>
  );
};
import { Box } from "@working-cv/design-system";

import type { Decorator, Parameters as StorybookParameters } from "@storybook/react";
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

export function withParameters<T extends { parameters?: StorybookParameters }>(
  story: T,
  parameters: StorybookParameters,
): T {
  return {
    ...story,
    parameters: {
      ...story.parameters,
      ...parameters,
    },
  };
}
import { Box } from "@working-cv/design-system";

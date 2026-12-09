import type { Decorator } from "@storybook/react";
import { Box } from "@working-cv/design-system";

export const ThemeDecorator: Decorator = (Story) => (
  <Box
    style={{
      minHeight: "100dvh",
      padding: "var(--dimension-6)",
      background: "var(--background-layer)",
      color: "var(--foreground-neutral)",
    }}
  >
    <Story />
  </Box>
);

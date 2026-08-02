import { Box } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function BoxCatalog() {
  return (
    <Box
      style={{
        padding: "var(--dimension-3)",
        borderRadius: "var(--radius-container)",
        background: "var(--background-neutral)",
      }}
    >
      Box
    </Box>
  );
}
const meta = { title: "Catalog/Box", component: BoxCatalog } satisfies Meta<typeof BoxCatalog>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

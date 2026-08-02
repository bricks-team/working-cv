import { Box, Flex } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function FlexCatalog() {
  return (
    <Flex align="center" gap="x3" wrap="wrap">
      {["One", "Two", "Three"].map((item) => (
        <Box
          key={item}
          style={{ padding: "var(--dimension-3)", background: "var(--background-neutral)" }}
        >
          {item}
        </Box>
      ))}
    </Flex>
  );
}
const meta = { title: "Catalog/Flex", component: FlexCatalog } satisfies Meta<typeof FlexCatalog>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

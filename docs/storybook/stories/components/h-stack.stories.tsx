import { Box, HStack } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function HStackCatalog() {
  return (
    <HStack gap="x2">
      <Box>HStack</Box>
      <Box>Row</Box>
    </HStack>
  );
}
const meta = { title: "Catalog/HStack", component: HStackCatalog } satisfies Meta<
  typeof HStackCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

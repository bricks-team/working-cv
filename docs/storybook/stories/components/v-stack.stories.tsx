import { Box, VStack } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function VStackCatalog() {
  return (
    <VStack gap="x2">
      <Box>VStack</Box>
      <Box>Column</Box>
    </VStack>
  );
}
const meta = { title: "Catalog/VStack", component: VStackCatalog } satisfies Meta<
  typeof VStackCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

import { Box, Stack } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function StackCatalog() {
  return (
    <Stack gap="x3">
      <Box>First</Box>
      <Box>Second</Box>
    </Stack>
  );
}
const meta = { title: "Catalog/Stack", component: StackCatalog } satisfies Meta<
  typeof StackCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

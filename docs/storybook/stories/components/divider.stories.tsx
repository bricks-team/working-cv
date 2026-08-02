import { Divider, Stack } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function DividerCatalog() {
  return (
    <Stack gap="x3">
      <span>Above</span>
      <Divider />
      <span>Below</span>
    </Stack>
  );
}
const meta = { title: "Catalog/Divider", component: DividerCatalog } satisfies Meta<
  typeof DividerCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

import { Checkbox, Stack } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function CheckboxCatalog() {
  return (
    <Stack gap="x3">
      <Checkbox defaultChecked label="Available" />
      <Checkbox indeterminate label="Partially selected" />
      <Checkbox label="Not available" />
      <Checkbox disabled label="Disabled" />
    </Stack>
  );
}

const meta = { title: "Catalog/Checkbox", component: CheckboxCatalog } satisfies Meta<
  typeof CheckboxCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

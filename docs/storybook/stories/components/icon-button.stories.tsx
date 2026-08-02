import { IconButton, Stack } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";
import { VariantTable } from "./variant-table";

function IconButtonCatalog() {
  return (
    <Stack gap="x4">
      <VariantTable Component={IconButton} variantMap={{ size: ["small", "medium", "large"] }}>
        IconButton
      </VariantTable>
      <Stack direction="row" gap="x2" wrap="wrap">
        <IconButton aria-label="Add item" icon={<span>+</span>} />
        <IconButton aria-label="Remove item" icon={<span>−</span>} variant="critical" />
        <IconButton aria-label="Disabled item" disabled icon={<span>+</span>} />
      </Stack>
    </Stack>
  );
}

const meta = { title: "Catalog/IconButton", component: IconButtonCatalog } satisfies Meta<
  typeof IconButtonCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

import { IconButton, Stack } from "@working-cv/design-system";
import { MinusIcon, PlusIcon } from "@working-cv/icon";
import type { Meta, StoryObj } from "@storybook/react";
import { VariantTable } from "./variant-table";

function IconButtonCatalog() {
  return (
    <Stack gap="x4">
      <VariantTable
        rows={(["small", "medium", "large"] as const).map((size) => ({ size }))}
        render={({ size }) => <IconButton aria-label="Add item" icon={<PlusIcon />} size={size} />}
      />
      <Stack direction="row" gap="x2" wrap="wrap">
        <IconButton aria-label="Add item" icon={<PlusIcon />} />
        <IconButton aria-label="Remove item" icon={<MinusIcon />} variant="critical" />
        <IconButton aria-label="Disabled item" disabled icon={<PlusIcon />} />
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

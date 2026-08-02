import { Badge, Stack } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function BadgeCatalog() {
  return (
    <Stack direction="row" gap="x2" wrap="wrap">
      {(["neutral", "brand", "critical", "outline"] as const).map((variant) => (
        <Badge key={variant} variant={variant}>
          {variant}
        </Badge>
      ))}
    </Stack>
  );
}

const meta = { title: "Catalog/Badge", component: BadgeCatalog } satisfies Meta<
  typeof BadgeCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

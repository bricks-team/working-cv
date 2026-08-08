import { Badge, Stack } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

const tones = ["neutral", "brand", "informative", "positive", "warning", "critical"] as const;
const variants = ["weak", "solid", "outline"] as const;

function BadgeCatalog() {
  return (
    <Stack gap="x4">
      {variants.map((variant) => (
        <Stack direction="row" gap="x2" key={variant} wrap="wrap">
          {tones.map((tone) => (
            <Badge key={tone} tone={tone} variant={variant}>
              {tone}
            </Badge>
          ))}
        </Stack>
      ))}
      <Stack direction="row" gap="x2">
        <Badge>Medium</Badge>
        <Badge size="large">Large</Badge>
        <Badge title="This label is intentionally long">This label is intentionally long</Badge>
      </Stack>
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

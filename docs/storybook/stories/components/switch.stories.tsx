import { Stack, Switch } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function SwitchCatalog() {
  return (
    <Stack gap="x3">
      {(["small", "medium", "large"] as const).map((size) => (
        <Stack key={size} direction="row" gap="x3" align="center">
          <span>{size}</span>
          <Switch aria-label={`${size} off`} label="Off" size={size} />
          <Switch aria-label={`${size} on`} defaultChecked label="On" size={size} />
          <Switch aria-label={`${size} disabled`} disabled label="Disabled" size={size} />
        </Stack>
      ))}
    </Stack>
  );
}

const meta = { title: "Catalog/Switch", component: SwitchCatalog } satisfies Meta<
  typeof SwitchCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

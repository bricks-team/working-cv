import { Button, Tooltip } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function TooltipCatalog() {
  return (
    <Tooltip.Provider>
      <Tooltip.Root>
        <Tooltip.Trigger render={<Button variant="ghost">Hover or focus</Button>} />
        <Tooltip.Content>Helpful context</Tooltip.Content>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}

const meta = { title: "Catalog/Tooltip", component: TooltipCatalog } satisfies Meta<
  typeof TooltipCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

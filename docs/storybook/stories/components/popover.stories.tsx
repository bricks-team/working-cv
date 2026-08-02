import { Button, Popover } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function PopoverCatalog() {
  return (
    <Popover.Root>
      <Popover.Trigger render={<Button variant="outline">Open popover</Button>} />
      <Popover.Content>
        <Popover.Title>Details</Popover.Title>Positioned supporting content.
      </Popover.Content>
    </Popover.Root>
  );
}

const meta = { title: "Catalog/Popover", component: PopoverCatalog } satisfies Meta<
  typeof PopoverCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

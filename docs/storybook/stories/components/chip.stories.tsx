import { Chip, Stack } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function ChipCatalog() {
  return (
    <Stack direction="row" gap="x2" wrap="wrap">
      <Chip.Button>
        <Chip.Label>Action chip</Chip.Label>
      </Chip.Button>
      <Chip.Toggle defaultChecked>
        <Chip.Label>Toggle chip</Chip.Label>
      </Chip.Toggle>
      <Chip.RadioRoot aria-label="Position" defaultValue="first">
        <Chip.RadioItem value="first">
          <Chip.Label>First</Chip.Label>
        </Chip.RadioItem>
        <Chip.RadioItem value="second">
          <Chip.Label>Second</Chip.Label>
        </Chip.RadioItem>
      </Chip.RadioRoot>
    </Stack>
  );
}

const meta = { title: "Catalog/Chip", component: ChipCatalog } satisfies Meta<typeof ChipCatalog>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

import { Select, Stack } from "@working-cv/design-system";
import { SelectorIcon } from "@working-cv/icon";
import type { Meta, StoryObj } from "@storybook/react";

function SelectCatalog() {
  return (
    <Stack style={{ maxWidth: 320 }}>
      <Select.Root defaultValue="designer">
        <Select.Trigger aria-label="Role">
          <Select.Value />
          <Select.Icon>
            <SelectorIcon size={16} />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              <Select.List>
                <Select.Item value="designer">Designer</Select.Item>
                <Select.Item value="engineer">Engineer</Select.Item>
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </Stack>
  );
}

const meta = { title: "Catalog/Select", component: SelectCatalog } satisfies Meta<
  typeof SelectCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

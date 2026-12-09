import { Select, Stack } from "@working-cv/design-system";
import { SelectorIcon } from "@working-cv/icon";
import type { Meta, StoryObj } from "@storybook/react";

function SelectCatalog() {
  return (
    <Stack gap="x3" style={{ maxWidth: "calc(var(--spacing) * 80)" }}>
      {(["xsmall", "small", "medium", "large", "xlarge", "xxlarge"] as const).map((size) => (
        <Select.Root key={size}>
          <Select.Trigger aria-label={`${size} role`} size={size}>
            <Select.Value placeholder={`${size} select`} />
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
      ))}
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

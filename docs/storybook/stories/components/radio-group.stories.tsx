import { RadioGroup } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function RadioGroupCatalog() {
  return (
    <RadioGroup.Root aria-label="Employment type" defaultValue="full-time">
      <RadioGroup.Item label="Full time" value="full-time" />
      <RadioGroup.Item label="Contract" value="contract" />
    </RadioGroup.Root>
  );
}

const meta = { title: "Catalog/RadioGroup", component: RadioGroupCatalog } satisfies Meta<
  typeof RadioGroupCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

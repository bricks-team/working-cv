import { Button, MonthPicker } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";

function MonthPickerCatalog() {
  const [month, setMonth] = useState<Date | null>(new Date(2026, 6, 1));
  return (
    <MonthPicker
      value={month}
      onValueChange={setMonth}
      trigger={<Button variant="outline">Single month</Button>}
    />
  );
}

const meta = { title: "Catalog/MonthPicker", component: MonthPickerCatalog } satisfies Meta<
  typeof MonthPickerCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

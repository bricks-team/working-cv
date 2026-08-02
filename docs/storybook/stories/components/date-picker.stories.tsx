import { Button, DatePicker } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";

function DatePickerCatalog() {
  const [date, setDate] = useState<Date | null>(new Date(2026, 6, 20));
  return (
    <DatePicker
      value={date}
      onValueChange={setDate}
      trigger={<Button variant="outline">Single date</Button>}
    />
  );
}

const meta = { title: "Catalog/DatePicker", component: DatePickerCatalog } satisfies Meta<
  typeof DatePickerCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

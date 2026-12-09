import { Button, MonthRangePicker, type CalendarDate } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";

function MonthRangePickerCatalog() {
  const [range, setRange] = useState<[CalendarDate | null, CalendarDate | null]>([
    { year: 2026, month: 1, day: 1 },
    { year: 2026, month: 7, day: 1 },
  ]);
  return (
    <MonthRangePicker
      startDate={range[0]}
      endDate={range[1]}
      onRangeChange={setRange}
      trigger={<Button variant="outline">Month range</Button>}
    />
  );
}

const meta = {
  title: "Catalog/MonthRangePicker",
  component: MonthRangePickerCatalog,
} satisfies Meta<typeof MonthRangePickerCatalog>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

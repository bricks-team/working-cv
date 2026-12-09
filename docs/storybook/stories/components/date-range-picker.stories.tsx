import { Button, DateRangePicker, type CalendarDate } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";

function DateRangePickerCatalog() {
  const [range, setRange] = useState<[CalendarDate | null, CalendarDate | null]>([
    { year: 2026, month: 7, day: 10 },
    { year: 2026, month: 7, day: 20 },
  ]);
  return (
    <DateRangePicker
      startDate={range[0]}
      endDate={range[1]}
      onRangeChange={setRange}
      trigger={<Button variant="outline">Date range</Button>}
    />
  );
}

const meta = { title: "Catalog/DateRangePicker", component: DateRangePickerCatalog } satisfies Meta<
  typeof DateRangePickerCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

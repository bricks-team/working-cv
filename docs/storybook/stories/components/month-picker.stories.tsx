import { Button, Field, MonthPicker, type CalendarDate } from "@working-cv/design-system";
import { SelectorIcon } from "@working-cv/icon";
import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";

function formatMonth(date: CalendarDate) {
  return `${date.year}-${String(date.month).padStart(2, "0")}`;
}

function MonthPickerCatalog() {
  const [month, setMonth] = useState<CalendarDate | null>({ year: 2026, month: 7, day: 1 });
  return (
    <Field.Root className="w-64" controlId="storybook-month">
      <Field.Label htmlFor="storybook-month">Start month</Field.Label>
      <MonthPicker
        className="w-full"
        onValueChange={setMonth}
        trigger={
          <Button
            className="w-full"
            id="storybook-month"
            suffix={<SelectorIcon />}
            variant="control"
            weight="regular"
          >
            {month ? formatMonth(month) : "YYYY-MM"}
          </Button>
        }
        value={month}
      />
    </Field.Root>
  );
}

const meta = { title: "Catalog/MonthPicker", component: MonthPickerCatalog } satisfies Meta<
  typeof MonthPickerCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };

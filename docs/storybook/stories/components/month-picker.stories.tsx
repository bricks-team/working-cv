import { Button, Field, MonthPicker } from "@working-cv/design-system";
import { SelectorIcon } from "@working-cv/icon";
import type { Meta, StoryObj } from "@storybook/react";
import { format } from "date-fns";
import { useState } from "react";

function MonthPickerCatalog() {
  const [month, setMonth] = useState<Date | null>(new Date(2026, 6, 1));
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
            {month ? format(month, "yyyy-MM") : "YYYY-MM"}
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

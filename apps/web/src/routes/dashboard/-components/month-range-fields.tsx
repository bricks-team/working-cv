import { SelectorIcon } from "@working-cv/icon";
import { Button, Field, Grid, MonthPicker } from "@working-cv/design-system";
import { useId } from "react";
import { getLocale } from "~/paraglide/runtime";
import { m } from "~/paraglide/messages";

const DATE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

function parseMonth(value: string) {
  if (!(value && DATE_PATTERN.test(value))) return undefined;
  const [year, month] = value.split("-").map(Number);
  const date = new Date(year ?? 0, (month ?? 1) - 1, 1);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function formatMonth(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

const pickerLabels = () => ({
  monthWheel: m.date_picker_month(),
  toggle: m.date_picker_month_year(),
  yearWheel: m.date_picker_year(),
});

interface MonthRangeFieldsProps {
  readonly endDate: string;
  readonly endDateDisabled?: boolean;
  readonly endDateLabel: string;
  readonly endDatePlaceholder: string;
  readonly onEndDateChange: (value: string) => void;
  readonly onStartDateChange: (value: string) => void;
  readonly startDate: string;
  readonly startDateLabel: string;
  readonly startDatePlaceholder: string;
}

export function MonthRangeFields({
  endDate,
  endDateDisabled = false,
  endDateLabel,
  endDatePlaceholder,
  onEndDateChange,
  onStartDateChange,
  startDate,
  startDateLabel,
  startDatePlaceholder,
}: MonthRangeFieldsProps) {
  const startDateId = useId();
  const endDateId = useId();
  return (
    <Grid className="sm:grid-cols-2" gap="x4">
      <Field.Root controlId={startDateId}>
        <Field.Label htmlFor={startDateId}>{startDateLabel}</Field.Label>
        <MonthPicker
          ariaLabel={startDateLabel}
          className="w-full"
          defaultViewDate={parseMonth(startDatePlaceholder)}
          labels={pickerLabels()}
          locale={getLocale()}
          nextLabel={m.date_picker_next()}
          onValueChange={(date) => onStartDateChange(date ? formatMonth(date) : "")}
          previousLabel={m.date_picker_previous()}
          trigger={
            <Button
              aria-label={`${startDateLabel} ${startDate || startDatePlaceholder}`}
              className="w-full"
              data-placeholder={startDate ? undefined : ""}
              id={startDateId}
              suffix={<SelectorIcon />}
              type="button"
              variant="control"
              weight="regular"
            >
              {startDate || startDatePlaceholder}
            </Button>
          }
          value={parseMonth(startDate)}
        />
      </Field.Root>
      <Field.Root controlId={endDateId} disabled={endDateDisabled}>
        <Field.Label htmlFor={endDateId}>{endDateLabel}</Field.Label>
        <MonthPicker
          ariaLabel={endDateLabel}
          className="w-full"
          defaultViewDate={parseMonth(endDatePlaceholder)}
          disabled={endDateDisabled}
          labels={pickerLabels()}
          locale={getLocale()}
          nextLabel={m.date_picker_next()}
          onValueChange={(date) => onEndDateChange(date ? formatMonth(date) : "")}
          previousLabel={m.date_picker_previous()}
          trigger={
            <Button
              aria-label={`${endDateLabel} ${endDateDisabled ? endDatePlaceholder : endDate || endDatePlaceholder}`}
              className="w-full"
              data-placeholder={!endDate && !endDateDisabled ? "" : undefined}
              disabled={endDateDisabled}
              id={endDateId}
              suffix={<SelectorIcon />}
              type="button"
              variant="control"
              weight="regular"
            >
              {endDateDisabled ? endDatePlaceholder : endDate || endDatePlaceholder}
            </Button>
          }
          value={endDateDisabled ? undefined : parseMonth(endDate)}
        />
      </Field.Root>
    </Grid>
  );
}

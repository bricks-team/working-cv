import { SelectorIcon } from "@working-cv/icon";
import { Button, Grid, MonthPicker } from "@working-cv/design-system";
import { format, parse } from "date-fns";

const DATE_FORMAT = "yyyy-MM";
const DATE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const monthTriggerClassName =
  "w-full justify-start border-stroke-control bg-background-layer font-normal hover:border-stroke-strong hover:bg-background-layer active:bg-background-layer data-[pressed]:bg-background-layer focus-visible:border-stroke-focus focus-visible:ring-1 focus-visible:ring-focus-ring-color focus-visible:outline-none disabled:border-stroke-control disabled:bg-background-disabled [&>span]:w-full [&>span>span:first-child]:flex-1 [&>span>span:first-child]:text-left";

function parseMonth(value: string) {
  if (!(value && DATE_PATTERN.test(value))) return undefined;
  const date = parse(value, DATE_FORMAT, new Date());
  return Number.isNaN(date.getTime()) ? undefined : date;
}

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
  return (
    <Grid className="sm:grid-cols-2" gap="x4">
      <MonthPicker
        ariaLabel={startDateLabel}
        onValueChange={(date) => onStartDateChange(date ? format(date, DATE_FORMAT) : "")}
        trigger={
          <Button
            aria-label={`${startDateLabel} ${startDate || startDatePlaceholder}`}
            className={monthTriggerClassName}
            suffix={<SelectorIcon />}
            type="button"
            variant="outline"
          >
            {startDate || startDatePlaceholder}
          </Button>
        }
        value={parseMonth(startDate)}
      />
      <MonthPicker
        ariaLabel={endDateLabel}
        disabled={endDateDisabled}
        onValueChange={(date) => onEndDateChange(date ? format(date, DATE_FORMAT) : "")}
        trigger={
          <Button
            aria-label={`${endDateLabel} ${endDateDisabled ? endDatePlaceholder : endDate || endDatePlaceholder}`}
            className={monthTriggerClassName}
            disabled={endDateDisabled}
            suffix={<SelectorIcon />}
            type="button"
            variant="outline"
          >
            {endDateDisabled ? endDatePlaceholder : endDate || endDatePlaceholder}
          </Button>
        }
        value={endDateDisabled ? undefined : parseMonth(endDate)}
      />
    </Grid>
  );
}

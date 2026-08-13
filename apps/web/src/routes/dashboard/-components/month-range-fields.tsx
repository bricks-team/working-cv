import { SelectorIcon } from "@working-cv/icon";
import { Button, Field, Grid, MonthPicker } from "@working-cv/design-system";
import { format, parse, type Locale as DateFnsLocale } from "date-fns";
import { enUS, ja, ko, zhCN, zhTW } from "date-fns/locale";
import { useId } from "react";
import { getLocale, type Locale } from "~/paraglide/runtime";
import { m } from "~/paraglide/messages";

const DATE_FORMAT = "yyyy-MM";
const DATE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
function parseMonth(value: string) {
  if (!(value && DATE_PATTERN.test(value))) return undefined;
  const date = parse(value, DATE_FORMAT, new Date());
  return Number.isNaN(date.getTime()) ? undefined : date;
}

const dateLocales = {
  en: enUS,
  ja,
  ko,
  "zh-Hans": zhCN,
  "zh-Hant": zhTW,
} satisfies Record<Locale, DateFnsLocale>;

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
  const dateLocale = dateLocales[getLocale()];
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
          locale={dateLocale}
          nextLabel={m.date_picker_next()}
          onValueChange={(date) => onStartDateChange(date ? format(date, DATE_FORMAT) : "")}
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
          locale={dateLocale}
          nextLabel={m.date_picker_next()}
          onValueChange={(date) => onEndDateChange(date ? format(date, DATE_FORMAT) : "")}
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

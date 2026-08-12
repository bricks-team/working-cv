import { SelectorIcon } from "@working-cv/icon";
import { Button, Grid, MonthPicker } from "@working-cv/design-system";
import { format, parse, type Locale as DateFnsLocale } from "date-fns";
import { enUS, ja, ko, zhCN, zhTW } from "date-fns/locale";
import { getLocale, type Locale } from "~/paraglide/runtime";
import { m } from "~/paraglide/messages";

const DATE_FORMAT = "yyyy-MM";
const DATE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const monthTriggerClassName =
  "w-full justify-start [&>span]:w-full [&>span>span:first-child]:flex-1 [&>span>span:first-child]:text-left";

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
  return (
    <Grid className="sm:grid-cols-2" gap="x4">
      <MonthPicker
        ariaLabel={startDateLabel}
        defaultViewDate={parseMonth(startDatePlaceholder)}
        locale={dateLocale}
        nextLabel={m.date_picker_next()}
        onValueChange={(date) => onStartDateChange(date ? format(date, DATE_FORMAT) : "")}
        previousLabel={m.date_picker_previous()}
        trigger={
          <Button
            aria-label={`${startDateLabel} ${startDate || startDatePlaceholder}`}
            className={monthTriggerClassName}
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
      <MonthPicker
        ariaLabel={endDateLabel}
        defaultViewDate={parseMonth(endDatePlaceholder)}
        disabled={endDateDisabled}
        locale={dateLocale}
        nextLabel={m.date_picker_next()}
        onValueChange={(date) => onEndDateChange(date ? format(date, DATE_FORMAT) : "")}
        previousLabel={m.date_picker_previous()}
        trigger={
          <Button
            aria-label={`${endDateLabel} ${endDateDisabled ? endDatePlaceholder : endDate || endDatePlaceholder}`}
            className={monthTriggerClassName}
            disabled={endDateDisabled}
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
    </Grid>
  );
}

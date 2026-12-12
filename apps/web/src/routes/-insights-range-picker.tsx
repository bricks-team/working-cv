import { ChipTab, DateRangePicker, type CalendarDate } from "@working-cv/design-system";
import { m } from "~/paraglide/messages";
import { getLocale } from "~/paraglide/runtime";
import { fromCalendarDate, toCalendarDate } from "./-insights-range";

interface InsightsRangePickerProps {
  readonly disabled?: boolean;
  readonly from: string;
  readonly maxDate: CalendarDate;
  readonly onChange: (range: { from: string; to: string }) => void;
  readonly selected: boolean;
  readonly to: string;
  readonly value: string;
}

export default function InsightsRangePicker({
  disabled = false,
  from,
  maxDate,
  onChange,
  selected,
  to,
  value,
}: InsightsRangePickerProps) {
  return (
    <DateRangePicker
      ariaLabel={m.insights_range_picker_label()}
      className="min-w-0"
      disabled={disabled}
      endDate={toCalendarDate(to)}
      labels={{
        monthWheel: m.date_picker_month(),
        toggle: m.date_picker_month_year(),
        yearWheel: m.date_picker_year(),
      }}
      locale={getLocale()}
      maxDate={maxDate}
      nextLabel={m.date_picker_next()}
      onChange={([start, end]) => {
        if (start && end) onChange({ from: fromCalendarDate(start), to: fromCalendarDate(end) });
      }}
      previousLabel={m.date_picker_previous()}
      startDate={toCalendarDate(from)}
      trigger={
        <ChipTab.Trigger
          className="@max-3xl:h-full @max-3xl:w-full"
          disabled={disabled}
          value={value}
        >
          {m.insights_range_custom()}
          {selected && (
            <span className="sr-only"> {m.insights_range_custom_value({ from, to })}</span>
          )}
        </ChipTab.Trigger>
      }
    />
  );
}

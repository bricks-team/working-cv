import { ChipTab, DateRangePicker } from "@working-cv/design-system";
import { m } from "~/paraglide/messages";
import { getLocale } from "~/paraglide/runtime";
import { fromCalendarDate, toCalendarDate } from "./-insights-range";

interface InsightsRangePickerProps {
  readonly disabled?: boolean;
  readonly from: string;
  readonly maxDate: Date;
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
      disabled={disabled}
      endDate={toCalendarDate(to)}
      labels={{
        monthWheel: m.date_picker_month(),
        toggle: m.date_picker_month_year(),
        yearWheel: m.date_picker_year(),
      }}
      locale={getLocale()}
      maxDate={new Date(maxDate.getUTCFullYear(), maxDate.getUTCMonth(), maxDate.getUTCDate())}
      nextLabel={m.date_picker_next()}
      onChange={([start, end]) => {
        if (start && end) onChange({ from: fromCalendarDate(start), to: fromCalendarDate(end) });
      }}
      previousLabel={m.date_picker_previous()}
      startDate={toCalendarDate(from)}
      trigger={
        <ChipTab.Trigger disabled={disabled} value={value}>
          {selected ? m.insights_range_custom_value({ from, to }) : m.insights_range_custom()}
        </ChipTab.Trigger>
      }
    />
  );
}

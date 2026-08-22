import { ChipTab, DateRangePicker, type DateRange } from "@working-cv/design-system";
import { type Locale as DateFnsLocale } from "date-fns";
import { enUS, ja, ko, zhCN, zhTW } from "date-fns/locale";
import { useState } from "react";
import { m } from "~/paraglide/messages";
import { getLocale, type Locale } from "~/paraglide/runtime";
import { fromCalendarDate, toCalendarDate } from "./-insights-range";

const dateLocales = {
  en: enUS,
  ja,
  ko,
  "zh-Hans": zhCN,
  "zh-Hant": zhTW,
} satisfies Record<Locale, DateFnsLocale>;

interface InsightsRangePickerProps {
  readonly from: string;
  readonly maxDate: Date;
  readonly onChange: (range: { from: string; to: string }) => void;
  readonly selected: boolean;
  readonly to: string;
  readonly value: string;
}

export default function InsightsRangePicker({
  from,
  maxDate,
  onChange,
  selected,
  to,
  value,
}: InsightsRangePickerProps) {
  // The calendar reports the opening click as a half range, so it is held here
  // until the visitor closes the range and the panel can refetch once.
  const [draft, setDraft] = useState<DateRange | null>(null);
  const [startDate, endDate] = draft ?? [toCalendarDate(from), toCalendarDate(to)];
  const commit = (next: DateRange) => {
    const [nextStart, nextEnd] = next;
    if (nextStart && nextEnd) {
      setDraft(null);
      onChange({ from: fromCalendarDate(nextStart), to: fromCalendarDate(nextEnd) });
      return;
    }
    setDraft(next);
  };

  return (
    <DateRangePicker
      ariaLabel={m.insights_range_picker_label()}
      endDate={endDate}
      locale={dateLocales[getLocale()]}
      maxDate={maxDate}
      nextLabel={m.date_picker_next()}
      onChange={commit}
      previousLabel={m.date_picker_previous()}
      startDate={startDate}
      trigger={
        <ChipTab.Trigger value={value}>
          {selected ? m.insights_range_custom_value({ from, to }) : m.insights_range_custom()}
        </ChipTab.Trigger>
      }
    />
  );
}

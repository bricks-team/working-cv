import { useState, type ReactElement } from "react";
import { cn } from "../../cn";
import { Box } from "../../layout";
import { Calendar, YearCalendar } from "./calendar";
import { compareDates, dateKey, isSameDate, isSameMonth, type CalendarDate } from "./calendar-date";
import type { CellState } from "./grids";
import { PickerPopover, resolveLabels, type PickerProps, usePickerOpen } from "./picker";
import styles from "./date-picker.module.css";

export type DateRange = [CalendarDate | null, CalendarDate | null];

interface RangePickerProps extends Omit<PickerProps, "trigger"> {
  endDate?: CalendarDate | null;
  onChange?: (range: DateRange) => void;
  onRangeChange?: (range: DateRange) => void;
  startDate?: CalendarDate | null;
  trigger?: ReactElement | ((range: DateRange) => ReactElement);
}

export type DateRangePickerProps = RangePickerProps;
export type MonthRangePickerProps = RangePickerProps;

function rangeState(
  date: CalendarDate,
  start: CalendarDate | null,
  end: CalendarDate | null,
  same: (left: CalendarDate, right?: CalendarDate | null) => boolean,
): CellState {
  const rangeStart = same(date, start);
  const rangeEnd = same(date, end);
  const rangeComplete = start != null && end != null;
  const inRange = rangeComplete && compareDates(date, start) > 0 && compareDates(date, end) < 0;
  return {
    inRange,
    rangeComplete,
    rangeEnd,
    rangeStart,
    selected: rangeStart || rangeEnd || inRange,
  };
}

function RangePicker({
  ariaLabel,
  className,
  defaultViewDate,
  disabled,
  endDate = null,
  labels,
  locale,
  maxDate,
  minDate,
  month,
  nextLabel,
  onChange,
  onRangeChange,
  previousLabel,
  startDate = null,
  trigger,
  ...props
}: RangePickerProps & { month: boolean }) {
  const [open, setOpen] = usePickerOpen(disabled);
  const resolved = resolveLabels({
    ariaLabel,
    fallbackAriaLabel: month ? "month" : "date",
    labels,
    locale,
    nextLabel,
    previousLabel,
  });
  const same = month ? isSameMonth : isSameDate;
  const rangeKey = `${startDate ? dateKey(startDate) : ""}/${endDate ? dateKey(endDate) : ""}`;
  const [draft, setDraft] = useState<{ rangeKey: string; start: CalendarDate } | null>(null);
  if (draft && (!open || draft.rangeKey !== rangeKey)) {
    setDraft(
      open && !endDate && same(draft.start, startDate) ? { rangeKey, start: draft.start } : null,
    );
  }
  const openStart = draft?.start ?? startDate;
  const openEnd = draft ? null : endDate;

  const shared = {
    defaultViewDate,
    getState: (date: CalendarDate) => rangeState(date, openStart, openEnd, same),
    labels: resolved.labels,
    locale: resolved.locale,
    max: maxDate,
    min: minDate,
    onSelect: (picked: CalendarDate) => {
      const complete = draft && compareDates(picked, draft.start) >= 0;
      setDraft(complete ? null : { rangeKey, start: picked });
      const range: DateRange = complete ? [draft.start, picked] : [picked, null];
      onChange?.(range);
      onRangeChange?.(range);
      if (complete) setOpen(false);
    },
    value: openStart ?? openEnd,
  };

  return (
    <Box className={cn(styles.root, className)} {...props}>
      <PickerPopover
        ariaLabel={resolved.ariaLabel}
        disabled={disabled}
        open={open}
        setOpen={setOpen}
        trigger={typeof trigger === "function" ? trigger([startDate, endDate]) : trigger}
      >
        {month ? <YearCalendar {...shared} /> : <Calendar {...shared} />}
      </PickerPopover>
    </Box>
  );
}

export function DateRangePicker(props: DateRangePickerProps) {
  return <RangePicker {...props} month={false} />;
}

export function MonthRangePicker(props: MonthRangePickerProps) {
  return <RangePicker {...props} month />;
}

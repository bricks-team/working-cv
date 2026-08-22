import { useState, type ReactElement } from "react";
import { cn } from "../../cn";
import { Box } from "../../layout";
import { Calendar, YearCalendar } from "./calendar";
import {
  compareDates,
  fromLocalDate,
  isSameDate,
  isSameMonth,
  toLocalDate,
  type CalendarDate,
} from "./calendar-date";
import type { CellState } from "./grids";
import { PickerPopover, resolveLabels, type PickerProps, usePickerOpen } from "./picker";
import styles from "./date-picker.module.css";

export type DateRange = [Date | null, Date | null];

interface RangePickerProps extends Omit<PickerProps, "trigger"> {
  endDate?: Date | null;
  onChange?: (range: DateRange) => void;
  onRangeChange?: (range: DateRange) => void;
  startDate?: Date | null;
  trigger?: ReactElement | ((range: DateRange) => ReactElement);
}

export type DateRangePickerProps = RangePickerProps;
export type MonthRangePickerProps = RangePickerProps;

/**
 * The first click opens a range, the second closes it. Clicking before the open
 * start moves the start instead of producing a backwards range.
 */
function nextRange(
  start: CalendarDate | null,
  end: CalendarDate | null,
  picked: CalendarDate,
): [CalendarDate, CalendarDate | null] {
  if (!start || end || compareDates(picked, start) < 0) return [picked, null];
  return [start, picked];
}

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
  const start = startDate ? fromLocalDate(startDate) : null;
  const end = endDate ? fromLocalDate(endDate) : null;
  // Held locally so a half-open range can be drawn before the parent hears about it.
  const [draft, setDraft] = useState<CalendarDate | null>(null);
  const openStart = draft ?? start;
  const openEnd = draft ? null : end;
  const same = month ? isSameMonth : isSameDate;

  const commit = (picked: CalendarDate) => {
    const [nextStart, nextEnd] = nextRange(openStart, openEnd, picked);
    setDraft(nextEnd ? null : nextStart);
    const range: DateRange = [toLocalDate(nextStart), nextEnd ? toLocalDate(nextEnd) : null];
    onChange?.(range);
    onRangeChange?.(range);
    if (nextEnd) setOpen(false);
  };

  const shared = {
    defaultViewDate: defaultViewDate ? fromLocalDate(defaultViewDate) : undefined,
    getState: (date: CalendarDate) => rangeState(date, openStart, openEnd, same),
    labels: resolved.labels,
    locale: resolved.locale,
    max: maxDate ? fromLocalDate(maxDate) : undefined,
    min: minDate ? fromLocalDate(minDate) : undefined,
    onSelect: commit,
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

import { cn } from "../../cn";
import { Box } from "../../layout";
import { Calendar, YearCalendar } from "./calendar";
import {
  fromLocalDate,
  isSameDate,
  isSameMonth,
  toLocalDate,
  type CalendarDate,
} from "./calendar-date";
import { PickerPopover, resolveLabels, type PickerProps, usePickerOpen } from "./picker";
import styles from "./date-picker.module.css";

function emptyState(selected: boolean) {
  return { inRange: false, rangeComplete: false, rangeEnd: false, rangeStart: false, selected };
}

export interface DatePickerProps extends PickerProps {
  onChange?: (value: Date | null) => void;
  onValueChange?: (value: Date | null) => void;
  value?: Date | null;
}

export function DatePicker({
  ariaLabel,
  className,
  defaultViewDate,
  disabled,
  labels,
  locale,
  maxDate,
  minDate,
  nextLabel,
  onChange,
  onValueChange,
  previousLabel,
  trigger,
  value = null,
  ...props
}: DatePickerProps) {
  const [open, setOpen] = usePickerOpen(disabled);
  const resolved = resolveLabels({ ariaLabel, labels, locale, nextLabel, previousLabel });
  const selected = value ? fromLocalDate(value) : null;
  const commit = (date: CalendarDate) => {
    const next = toLocalDate(date);
    onChange?.(next);
    onValueChange?.(next);
    setOpen(false);
  };

  return (
    <Box className={cn(styles.root, className)} {...props}>
      <PickerPopover
        ariaLabel={resolved.ariaLabel}
        disabled={disabled}
        open={open}
        setOpen={setOpen}
        trigger={trigger}
      >
        <Calendar
          defaultViewDate={defaultViewDate ? fromLocalDate(defaultViewDate) : undefined}
          getState={(date) => emptyState(isSameDate(date, selected))}
          labels={resolved.labels}
          locale={resolved.locale}
          max={maxDate ? fromLocalDate(maxDate) : undefined}
          min={minDate ? fromLocalDate(minDate) : undefined}
          onSelect={commit}
          value={selected}
        />
      </PickerPopover>
    </Box>
  );
}

export interface MonthPickerProps extends PickerProps {
  onChange?: (value: Date | null) => void;
  onValueChange?: (value: Date | null) => void;
  value?: Date | null;
}

export function MonthPicker({
  ariaLabel,
  className,
  defaultViewDate,
  disabled,
  labels,
  locale,
  maxDate,
  minDate,
  nextLabel,
  onChange,
  onValueChange,
  previousLabel,
  trigger,
  value = null,
  ...props
}: MonthPickerProps) {
  const [open, setOpen] = usePickerOpen(disabled);
  const resolved = resolveLabels({
    ariaLabel,
    fallbackAriaLabel: "month",
    labels,
    locale,
    nextLabel,
    previousLabel,
  });
  const selected = value ? fromLocalDate(value) : null;
  const commit = (date: CalendarDate) => {
    const next = toLocalDate(date);
    onChange?.(next);
    onValueChange?.(next);
    setOpen(false);
  };

  return (
    <Box className={cn(styles.root, className)} {...props}>
      <PickerPopover
        ariaLabel={resolved.ariaLabel}
        disabled={disabled}
        open={open}
        setOpen={setOpen}
        trigger={trigger}
      >
        <YearCalendar
          defaultViewDate={defaultViewDate ? fromLocalDate(defaultViewDate) : undefined}
          getState={(date) => emptyState(isSameMonth(date, selected))}
          labels={resolved.labels}
          locale={resolved.locale}
          max={maxDate ? fromLocalDate(maxDate) : undefined}
          min={minDate ? fromLocalDate(minDate) : undefined}
          onSelect={commit}
          value={selected}
        />
      </PickerPopover>
    </Box>
  );
}

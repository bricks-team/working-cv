import { cn } from "../../cn";
import { Box } from "../../layout";
import { Calendar, YearCalendar } from "./calendar";
import { isSameDate, isSameMonth, type CalendarDate } from "./calendar-date";
import { PickerPopover, resolveLabels, type PickerProps, usePickerOpen } from "./picker";
import styles from "./date-picker.module.css";

function emptyState(selected: boolean) {
  return { inRange: false, rangeComplete: false, rangeEnd: false, rangeStart: false, selected };
}

export interface DatePickerProps extends PickerProps {
  onChange?: (value: CalendarDate | null) => void;
  onValueChange?: (value: CalendarDate | null) => void;
  value?: CalendarDate | null;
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
  const commit = (date: CalendarDate) => {
    onChange?.(date);
    onValueChange?.(date);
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
          defaultViewDate={defaultViewDate}
          getState={(date) => emptyState(isSameDate(date, value))}
          labels={resolved.labels}
          locale={resolved.locale}
          max={maxDate}
          min={minDate}
          onSelect={commit}
          value={value}
        />
      </PickerPopover>
    </Box>
  );
}

export interface MonthPickerProps extends PickerProps {
  onChange?: (value: CalendarDate | null) => void;
  onValueChange?: (value: CalendarDate | null) => void;
  value?: CalendarDate | null;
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
  const commit = (date: CalendarDate) => {
    onChange?.(date);
    onValueChange?.(date);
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
          defaultViewDate={defaultViewDate}
          getState={(date) => emptyState(isSameMonth(date, value))}
          labels={resolved.labels}
          locale={resolved.locale}
          max={maxDate}
          min={minDate}
          onSelect={commit}
          value={value}
        />
      </PickerPopover>
    </Box>
  );
}

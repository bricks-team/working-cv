import { ko } from "date-fns/locale/ko";
import ReactDatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { cn } from "../../cn";
import { Box } from "../../layout";
import { CalendarHeader } from "./navigation";
import { PickerPopover, type PickerProps, usePickerOpen } from "./picker";
import styles from "./date-picker.module.css";

export interface DatePickerProps extends PickerProps {
  dateFormat?: string;
  onChange?: (value: Date | null) => void;
  onValueChange?: (value: Date | null) => void;
  value?: Date | null;
}

export function DatePicker({
  ariaLabel = "날짜 선택",
  className,
  dateFormat = "yyyy년 MM월 dd일",
  defaultViewDate,
  disabled,
  locale = ko,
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
  const commit = (date: Date | null) => {
    onChange?.(date);
    onValueChange?.(date);
    setOpen(false);
  };
  return (
    <Box className={cn(styles.root, className)} {...props}>
      <PickerPopover {...{ ariaLabel, disabled, open, setOpen, trigger }}>
        <ReactDatePicker
          dateFormat={dateFormat}
          disabled={disabled}
          inline
          locale={locale}
          maxDate={maxDate}
          minDate={minDate}
          onChange={commit}
          openToDate={value ?? defaultViewDate}
          renderCustomHeader={(header) => (
            <CalendarHeader
              {...header}
              locale={locale}
              nextLabel={nextLabel}
              previousLabel={previousLabel}
            />
          )}
          selected={value}
          showPopperArrow={false}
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
  ariaLabel = "월 선택",
  className,
  defaultViewDate,
  disabled,
  locale = ko,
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
  const commit = (date: Date | null) => {
    onChange?.(date);
    onValueChange?.(date);
    setOpen(false);
  };
  return (
    <Box className={cn(styles.root, className)} {...props}>
      <PickerPopover {...{ ariaLabel, disabled, open, setOpen, trigger }}>
        <ReactDatePicker
          disabled={disabled}
          inline
          locale={locale}
          maxDate={maxDate}
          minDate={minDate}
          onChange={commit}
          openToDate={value ?? defaultViewDate}
          renderCustomHeader={(header) => (
            <CalendarHeader
              {...header}
              locale={locale}
              mode="year"
              nextLabel={nextLabel}
              previousLabel={previousLabel}
            />
          )}
          selected={value}
          showFullMonthYearPicker
          showMonthYearPicker
          showPopperArrow={false}
        />
      </PickerPopover>
    </Box>
  );
}

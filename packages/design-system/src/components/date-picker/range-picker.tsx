import { ko } from "date-fns/locale/ko";
import type { ReactElement } from "react";
import ReactDatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { cn } from "../../cn";
import { Box } from "../../layout";
import { CalendarHeader } from "./navigation";
import { PickerPopover, type PickerProps, usePickerOpen } from "./picker";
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

function RangePicker({
  ariaLabel,
  className,
  defaultViewDate,
  disabled,
  endDate = null,
  locale = ko,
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
  const range: DateRange = [startDate, endDate];
  const commit = (dates: [Date | null, Date | null]) => {
    onChange?.(dates);
    onRangeChange?.(dates);
    if (dates[0] && dates[1]) setOpen(false);
  };
  return (
    <Box className={cn(styles.root, className)} {...props}>
      <PickerPopover
        ariaLabel={ariaLabel ?? (month ? "기간 선택 (월)" : "기간 선택")}
        disabled={disabled}
        open={open}
        setOpen={setOpen}
        trigger={typeof trigger === "function" ? trigger(range) : trigger}
      >
        <ReactDatePicker
          disabled={disabled}
          endDate={endDate}
          inline
          locale={locale}
          maxDate={maxDate}
          minDate={minDate}
          onChange={commit}
          openToDate={startDate ?? endDate ?? defaultViewDate}
          renderCustomHeader={(header) => (
            <CalendarHeader
              {...header}
              locale={locale}
              mode={month ? "year" : "month"}
              nextLabel={nextLabel}
              previousLabel={previousLabel}
            />
          )}
          selectsRange
          showFullMonthYearPicker={month}
          showMonthYearPicker={month}
          showPopperArrow={false}
          startDate={startDate}
        />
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

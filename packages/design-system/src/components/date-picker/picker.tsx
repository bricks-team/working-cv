import { useEffect, useState, type ComponentProps, type ReactElement } from "react";
import { Button } from "../button";
import { Popover } from "../popover";
import type { CalendarLabels } from "./calendar";
import styles from "./date-picker.module.css";

const DEFAULT_LOCALE = "ko-KR";

const FALLBACK_LABELS = {
  en: {
    date: "Choose date",
    month: "Choose month",
    monthWheel: "Month",
    next: "Next",
    previous: "Previous",
    toggle: "Choose year and month",
    yearWheel: "Year",
  },
  ko: {
    date: "날짜 선택",
    month: "월 선택",
    monthWheel: "월",
    next: "다음",
    previous: "이전",
    toggle: "연도와 월 선택",
    yearWheel: "연도",
  },
} as const;

export interface PickerLabels {
  monthWheel?: string;
  toggle?: string;
  yearWheel?: string;
}

export interface PickerProps extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  ariaLabel?: string;
  defaultViewDate?: Date;
  disabled?: boolean;
  labels?: PickerLabels;
  /** A BCP 47 tag; the calendar reads its month, weekday and number formats from it. */
  locale?: string;
  maxDate?: Date;
  minDate?: Date;
  nextLabel?: string;
  previousLabel?: string;
  trigger?: ReactElement;
}

export function resolveLabels({
  ariaLabel,
  fallbackAriaLabel = "date",
  labels,
  locale = DEFAULT_LOCALE,
  nextLabel,
  previousLabel,
}: {
  ariaLabel?: string;
  fallbackAriaLabel?: "date" | "month";
  labels?: PickerLabels;
  locale?: string;
  nextLabel?: string;
  previousLabel?: string;
}): { ariaLabel: string; labels: CalendarLabels; locale: string } {
  const fallback = locale.startsWith("ko") ? FALLBACK_LABELS.ko : FALLBACK_LABELS.en;
  return {
    ariaLabel: ariaLabel ?? fallback[fallbackAriaLabel],
    labels: {
      monthWheel: labels?.monthWheel ?? fallback.monthWheel,
      next: nextLabel ?? fallback.next,
      previous: previousLabel ?? fallback.previous,
      toggle: labels?.toggle ?? fallback.toggle,
      yearWheel: labels?.yearWheel ?? fallback.yearWheel,
    },
    locale,
  };
}

export function PickerPopover({
  ariaLabel,
  children,
  disabled,
  open,
  setOpen,
  trigger,
}: {
  ariaLabel: string;
  children: ReactElement;
  disabled?: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  trigger?: ReactElement;
}) {
  return (
    <Popover.Root onOpenChange={disabled ? undefined : setOpen} open={open}>
      <Popover.Trigger
        disabled={disabled}
        render={
          trigger ?? (
            <Button size="small" variant="secondary">
              <Button.Label>{ariaLabel}</Button.Label>
            </Button>
          )
        }
      />
      <Popover.Content aria-label={ariaLabel} className={styles.content} sideOffset={4}>
        {children}
      </Popover.Content>
    </Popover.Root>
  );
}

export function usePickerOpen(disabled: boolean | undefined) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);
  return [open, setOpen] as const;
}

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  addMonths,
  addYears,
  clampDate,
  dateKey,
  fromLocalDate,
  isMonthOutOfBounds,
  resolveWeekStartsOn,
  startOfMonth,
  toUtcDate,
  weekDayLabels,
  type CalendarDate,
} from "./calendar-date";
import { DayGrid, MonthGrid, type CellStateResolver } from "./grids";
import { CalendarHeader } from "./navigation";
import { WheelPanel, type WheelOption } from "./wheel";
import styles from "./date-picker.module.css";

/** Bounded so the year column stays a finite list the visitor can scroll. */
const YEAR_SPAN = 100;

export interface CalendarLabels {
  monthWheel: string;
  next: string;
  previous: string;
  toggle: string;
  yearWheel: string;
}

export interface CalendarProps {
  labels: CalendarLabels;
  locale: string;
  max?: CalendarDate;
  min?: CalendarDate;
  viewDate: CalendarDate;
}

function useWheel(viewDate: CalendarDate, setViewDate: (date: CalendarDate) => void) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(viewDate);
  return {
    draft,
    open,
    setYear: (year: number) => setDraft((current) => ({ ...current, year })),
    setMonth: (month: number) => setDraft((current) => ({ ...current, month })),
    toggle: () => {
      if (open) {
        setOpen(false);
        setViewDate(draft);
        return;
      }
      setDraft(viewDate);
      setOpen(true);
    },
  };
}

function yearOptions(locale: string, around: number, min?: CalendarDate, max?: CalendarDate) {
  const format = new Intl.DateTimeFormat(locale, { timeZone: "UTC", year: "numeric" });
  const first = min?.year ?? around - YEAR_SPAN;
  const last = max?.year ?? around + YEAR_SPAN;
  return Array.from({ length: Math.max(1, last - first + 1) }, (_, index) => ({
    label: format.format(toUtcDate({ day: 1, month: 1, year: first + index })),
    value: first + index,
  })) satisfies WheelOption[];
}

function monthOptions(locale: string) {
  const format = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });
  return Array.from({ length: 12 }, (_, index) => ({
    label: format.format(toUtcDate({ day: 1, month: index + 1, year: 2024 })),
    value: index + 1,
  })) satisfies WheelOption[];
}

/** The day calendar: a month grid with a header that opens the year and month panel. */
export function Calendar({
  defaultViewDate,
  getState,
  labels,
  locale,
  max,
  min,
  onSelect,
  value,
}: Omit<CalendarProps, "viewDate"> & {
  defaultViewDate?: CalendarDate;
  getState: CellStateResolver;
  onSelect: (date: CalendarDate) => void;
  value?: CalendarDate | null;
}) {
  const today = fromLocalDate(new Date());
  const initial = startOfMonth(clampDate(value ?? defaultViewDate ?? today, min, max));
  const [viewDate, setViewDate] = useState(initial);
  const [focused, setFocused] = useState(value ?? initial);
  const wheel = useWheel(viewDate, setViewDate);
  const wheelId = useId();
  const gridRef = useRef<HTMLDivElement>(null);
  const shouldRestoreFocus = useRef(false);

  const weekStartsOn = resolveWeekStartsOn(locale);
  const monthLabel = new Intl.DateTimeFormat(locale, {
    month: "long",
    timeZone: "UTC",
    year: "numeric",
  }).format(toUtcDate(wheel.open ? wheel.draft : viewDate));

  const focusDate = (next: CalendarDate) => {
    setFocused(next);
    if (next.month !== viewDate.month || next.year !== viewDate.year)
      setViewDate(startOfMonth(next));
    shouldRestoreFocus.current = true;
  };

  useLayoutEffect(() => {
    if (!shouldRestoreFocus.current) return;
    shouldRestoreFocus.current = false;
    gridRef.current
      ?.querySelector<HTMLButtonElement>(`[data-calendar-date="${dateKey(focused)}"]`)
      ?.focus();
  }, [focused]);

  return (
    <div className={styles.calendar}>
      <CalendarHeader
        expanded={wheel.open}
        label={monthLabel}
        nextDisabled={isMonthOutOfBounds(addMonths(viewDate, 1), min, max) || wheel.open}
        nextLabel={labels.next}
        onNext={() => setViewDate(addMonths(viewDate, 1))}
        onPrevious={() => setViewDate(addMonths(viewDate, -1))}
        onToggle={wheel.toggle}
        previousDisabled={isMonthOutOfBounds(addMonths(viewDate, -1), min, max) || wheel.open}
        previousLabel={labels.previous}
        toggleLabel={labels.toggle}
        wheelId={wheelId}
      />
      {wheel.open ? (
        <WheelPanel
          id={wheelId}
          label={labels.toggle}
          month={{
            label: labels.monthWheel,
            onChange: wheel.setMonth,
            options: monthOptions(locale),
            value: wheel.draft.month,
          }}
          year={{
            label: labels.yearWheel,
            onChange: wheel.setYear,
            options: yearOptions(locale, viewDate.year, min, max),
            value: wheel.draft.year,
          }}
        />
      ) : (
        <div ref={gridRef}>
          <DayGrid
            focused={focused}
            getState={getState}
            gridLabel={monthLabel}
            locale={locale}
            max={max}
            min={min}
            month={viewDate}
            onFocusChange={focusDate}
            onSelect={onSelect}
            today={today}
            weekDayLabels={weekDayLabels(locale, weekStartsOn)}
            weekStartsOn={weekStartsOn}
          />
        </div>
      )}
    </div>
  );
}

/** The month calendar: twelve month cells with a header that scrolls the year. */
export function YearCalendar({
  defaultViewDate,
  getState,
  labels,
  locale,
  max,
  min,
  onSelect,
  value,
}: Omit<CalendarProps, "viewDate"> & {
  defaultViewDate?: CalendarDate;
  getState: CellStateResolver;
  onSelect: (date: CalendarDate) => void;
  value?: CalendarDate | null;
}) {
  const today = fromLocalDate(new Date());
  const initial = startOfMonth(clampDate(value ?? defaultViewDate ?? today, min, max));
  const [viewDate, setViewDate] = useState(initial);
  const [wheelOpen, setWheelOpen] = useState(false);
  const [draftYear, setDraftYear] = useState(initial.year);
  const wheelId = useId();

  const years = yearOptions(locale, viewDate.year, min, max);
  const yearLabel = new Intl.DateTimeFormat(locale, { timeZone: "UTC", year: "numeric" }).format(
    toUtcDate({ day: 1, month: 1, year: wheelOpen ? draftYear : viewDate.year }),
  );
  const optionFormatter = new Intl.DateTimeFormat(locale, {
    month: "long",
    timeZone: "UTC",
    year: "numeric",
  });

  useEffect(() => {
    if (!wheelOpen) setDraftYear(viewDate.year);
  }, [viewDate.year, wheelOpen]);

  return (
    <div className={styles.calendar}>
      <CalendarHeader
        expanded={wheelOpen}
        label={yearLabel}
        nextDisabled={isMonthOutOfBounds(addYears(viewDate, 1), min, max) || wheelOpen}
        nextLabel={labels.next}
        onNext={() => setViewDate(addYears(viewDate, 1))}
        onPrevious={() => setViewDate(addYears(viewDate, -1))}
        onToggle={() => {
          if (wheelOpen) {
            setWheelOpen(false);
            setViewDate((current) => ({ ...current, year: draftYear }));
            return;
          }
          setDraftYear(viewDate.year);
          setWheelOpen(true);
        }}
        previousDisabled={isMonthOutOfBounds(addYears(viewDate, -1), min, max) || wheelOpen}
        previousLabel={labels.previous}
        toggleLabel={labels.toggle}
        wheelId={wheelId}
      />
      {wheelOpen ? (
        <WheelPanel
          id={wheelId}
          label={labels.toggle}
          year={{
            label: labels.yearWheel,
            onChange: setDraftYear,
            options: years,
            value: draftYear,
          }}
        />
      ) : (
        <MonthGrid
          getState={getState}
          listLabel={yearLabel}
          locale={locale}
          max={max}
          min={min}
          onSelect={onSelect}
          optionLabel={(date) => optionFormatter.format(toUtcDate(date))}
          today={today}
          year={viewDate.year}
        />
      )}
    </div>
  );
}

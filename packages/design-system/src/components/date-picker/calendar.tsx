import { useId, useLayoutEffect, useRef, useState } from "react";
import {
  addMonths,
  clampDate,
  dateKey,
  daysInMonth,
  isMonthOutOfBounds,
  isSameMonth,
  resolveWeekStartsOn,
  startOfMonth,
  todayCalendarDate,
  toUtcMilliseconds,
  weekDayLabels,
  type CalendarDate,
} from "./calendar-date";
import { DayGrid, MonthGrid, type CellStateResolver } from "./grids";
import { CalendarHeader } from "./navigation";
import { WheelPanel, type WheelOption } from "./wheel";
import styles from "./date-picker.module.css";

const YEAR_SPAN = 100;

export interface CalendarLabels {
  monthWheel: string;
  next: string;
  previous: string;
  toggle: string;
  yearWheel: string;
}

interface CalendarProps {
  defaultViewDate?: CalendarDate;
  getState: CellStateResolver;
  labels: CalendarLabels;
  locale: string;
  max?: CalendarDate;
  min?: CalendarDate;
  onSelect: (date: CalendarDate) => void;
  value?: CalendarDate | null;
}

function yearOptions(locale: string, around: number, min?: CalendarDate, max?: CalendarDate) {
  const format = new Intl.DateTimeFormat(locale, { timeZone: "UTC", year: "numeric" });
  const first = min?.year ?? around - YEAR_SPAN;
  const last = max?.year ?? around + YEAR_SPAN;
  return Array.from({ length: Math.max(1, last - first + 1) }, (_, index) => ({
    label: format.format(toUtcMilliseconds({ day: 1, month: 1, year: first + index })),
    value: first + index,
  })) satisfies WheelOption[];
}

function monthOptions(locale: string) {
  const format = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });
  return Array.from({ length: 12 }, (_, index) => ({
    label: format.format(toUtcMilliseconds({ day: 1, month: index + 1, year: 2024 })),
    value: index + 1,
  })) satisfies WheelOption[];
}

export function Calendar({
  defaultViewDate,
  getState,
  labels,
  locale,
  max,
  min,
  onSelect,
  value,
}: CalendarProps) {
  const today = todayCalendarDate();
  const [cursor, setCursor] = useState(() => {
    const initial = clampDate(value ?? startOfMonth(defaultViewDate ?? today), min, max);
    return { month: startOfMonth(initial), preferredDay: initial.day };
  });
  const viewDate = clampDate(
    {
      ...cursor.month,
      day: Math.min(cursor.preferredDay, daysInMonth(cursor.month.year, cursor.month.month)),
    },
    min,
    max,
  );
  const focusKey = dateKey(viewDate);
  const [wheelDraft, setWheelDraft] = useState<CalendarDate | null>(null);
  const wheelId = useId();
  const gridRef = useRef<HTMLDivElement>(null);
  const shouldRestoreFocus = useRef(false);

  const showMonth = (month: CalendarDate) => {
    setCursor({
      month: startOfMonth(clampDate(month, min, max)),
      preferredDay: cursor.preferredDay,
    });
  };

  const weekStartsOn = resolveWeekStartsOn(locale);
  const monthLabel = new Intl.DateTimeFormat(locale, {
    month: "long",
    timeZone: "UTC",
    year: "numeric",
  }).format(toUtcMilliseconds(wheelDraft ?? viewDate));

  useLayoutEffect(() => {
    if (!shouldRestoreFocus.current) return;
    shouldRestoreFocus.current = false;
    gridRef.current
      ?.querySelector<HTMLButtonElement>(`[data-calendar-date="${focusKey}"]`)
      ?.focus();
  }, [focusKey]);

  return (
    <div className={styles.calendar}>
      <CalendarHeader
        expanded={wheelDraft !== null}
        label={monthLabel}
        nextDisabled={isMonthOutOfBounds(addMonths(viewDate, 1), min, max) || wheelDraft !== null}
        nextLabel={labels.next}
        onNext={() => showMonth(addMonths(viewDate, 1))}
        onPrevious={() => showMonth(addMonths(viewDate, -1))}
        onToggle={() => {
          if (wheelDraft && !isSameMonth(viewDate, wheelDraft)) {
            showMonth(wheelDraft);
          }
          setWheelDraft(wheelDraft ? null : startOfMonth(viewDate));
        }}
        previousDisabled={
          isMonthOutOfBounds(addMonths(viewDate, -1), min, max) || wheelDraft !== null
        }
        previousLabel={labels.previous}
        toggleLabel={labels.toggle}
        wheelId={wheelId}
      />
      {wheelDraft ? (
        <WheelPanel
          id={wheelId}
          label={labels.toggle}
          month={{
            label: labels.monthWheel,
            onChange: (month) => setWheelDraft((draft) => draft && { ...draft, month }),
            options: monthOptions(locale),
            value: wheelDraft.month,
          }}
          year={{
            label: labels.yearWheel,
            onChange: (year) => setWheelDraft((draft) => draft && { ...draft, year }),
            options: yearOptions(locale, viewDate.year, min, max),
            value: wheelDraft.year,
          }}
        />
      ) : (
        <div ref={gridRef}>
          <DayGrid
            getState={getState}
            gridLabel={monthLabel}
            locale={locale}
            max={max}
            min={min}
            onFocusChange={(next) => {
              const target = clampDate(next, min, max);
              if (dateKey(target) === focusKey) return;
              shouldRestoreFocus.current = true;
              setCursor({ month: startOfMonth(target), preferredDay: target.day });
            }}
            onPageChange={(next) => {
              if (isMonthOutOfBounds(next, min, max)) return;
              shouldRestoreFocus.current = true;
              showMonth(next);
            }}
            onSelect={onSelect}
            today={today}
            viewDate={viewDate}
            weekDayLabels={weekDayLabels(locale, weekStartsOn)}
            weekStartsOn={weekStartsOn}
          />
        </div>
      )}
    </div>
  );
}

export function YearCalendar({
  defaultViewDate,
  getState,
  labels,
  locale,
  max,
  min,
  onSelect,
  value,
}: CalendarProps) {
  const today = todayCalendarDate();
  const [viewYear, setViewYear] = useState(
    () => clampDate(value ?? defaultViewDate ?? today, min, max).year,
  );
  const [draftYear, setDraftYear] = useState<number | null>(null);
  const wheelId = useId();

  const yearLabel = new Intl.DateTimeFormat(locale, { timeZone: "UTC", year: "numeric" }).format(
    toUtcMilliseconds({ day: 1, month: 1, year: draftYear ?? viewYear }),
  );
  const optionFormatter = new Intl.DateTimeFormat(locale, {
    month: "long",
    timeZone: "UTC",
    year: "numeric",
  });

  return (
    <div className={styles.calendar}>
      <CalendarHeader
        expanded={draftYear !== null}
        label={yearLabel}
        nextDisabled={(max !== undefined && viewYear >= max.year) || draftYear !== null}
        nextLabel={labels.next}
        onNext={() => setViewYear(viewYear + 1)}
        onPrevious={() => setViewYear(viewYear - 1)}
        onToggle={() => {
          if (draftYear !== null) setViewYear(draftYear);
          setDraftYear(draftYear === null ? viewYear : null);
        }}
        previousDisabled={(min !== undefined && viewYear <= min.year) || draftYear !== null}
        previousLabel={labels.previous}
        toggleLabel={labels.toggle}
        wheelId={wheelId}
      />
      {draftYear !== null ? (
        <WheelPanel
          id={wheelId}
          label={labels.toggle}
          year={{
            label: labels.yearWheel,
            onChange: setDraftYear,
            options: yearOptions(locale, viewYear, min, max),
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
          optionLabel={(date) => optionFormatter.format(toUtcMilliseconds(date))}
          today={today}
          year={viewYear}
        />
      )}
    </div>
  );
}

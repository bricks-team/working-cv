import type { KeyboardEvent } from "react";
import {
  addDays,
  addMonths,
  buildMonthWeeks,
  dateKey,
  isDateOutOfBounds,
  isMonthOutOfBounds,
  isSameDate,
  isSameMonth,
  startOfWeek,
  toUtcDate,
  type CalendarDate,
  type WeekDay,
} from "./calendar-date";
import styles from "./date-picker.module.css";

export interface CellState {
  inRange: boolean;
  rangeComplete: boolean;
  rangeEnd: boolean;
  rangeStart: boolean;
  selected: boolean;
}

export type CellStateResolver = (date: CalendarDate) => CellState;

function stateAttributes(state: CellState, today: boolean, disabled: boolean) {
  return {
    "data-disabled": disabled ? "" : undefined,
    "data-in-range": state.inRange ? "" : undefined,
    "data-range-complete": state.rangeComplete ? "" : undefined,
    "data-range-end": state.rangeEnd ? "" : undefined,
    "data-range-start": state.rangeStart ? "" : undefined,
    "data-selected": state.selected ? "" : undefined,
    "data-today": today ? "" : undefined,
  };
}

export function DayGrid({
  focused,
  getState,
  gridLabel,
  locale,
  max,
  min,
  month,
  onFocusChange,
  onSelect,
  today,
  weekDayLabels: labels,
  weekStartsOn,
}: {
  focused: CalendarDate;
  getState: CellStateResolver;
  gridLabel: string;
  locale: string;
  max?: CalendarDate;
  min?: CalendarDate;
  month: CalendarDate;
  onFocusChange: (date: CalendarDate) => void;
  onSelect: (date: CalendarDate) => void;
  today: CalendarDate;
  weekDayLabels: readonly { key: string; long: string; short: string }[];
  weekStartsOn: WeekDay;
}) {
  const dayFormatter = new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" });
  const numberFormatter = new Intl.NumberFormat(locale);
  const weeks = buildMonthWeeks(month, weekStartsOn);

  const moveFocus = (date: CalendarDate, event: KeyboardEvent<HTMLButtonElement>) => {
    event.preventDefault();
    onFocusChange(date);
  };

  const handleKeyDown = (date: CalendarDate) => (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowLeft") moveFocus(addDays(date, -1), event);
    if (event.key === "ArrowRight") moveFocus(addDays(date, 1), event);
    if (event.key === "ArrowUp") moveFocus(addDays(date, -7), event);
    if (event.key === "ArrowDown") moveFocus(addDays(date, 7), event);
    if (event.key === "Home") moveFocus(startOfWeek(date, weekStartsOn), event);
    if (event.key === "End") moveFocus(addDays(startOfWeek(date, weekStartsOn), 6), event);
    if (event.key === "PageUp") moveFocus(addMonths(date, event.shiftKey ? -12 : -1), event);
    if (event.key === "PageDown") moveFocus(addMonths(date, event.shiftKey ? 12 : 1), event);
  };

  const rows = weeks.map((week) => {
    const cells = week.map((date, index) => ({
      date,
      key: date ? dateKey(date) : `${labels[index]?.key ?? index}-blank`,
    }));
    const anchor = week.find((date) => date != null);
    return { cells, key: anchor ? `week-${dateKey(anchor)}` : `${dateKey(month)}-week` };
  });

  return (
    <table aria-label={gridLabel} className={styles.grid}>
      <thead>
        <tr className={styles.weekRow}>
          {labels.map((label) => (
            <th aria-label={label.long} className={styles.weekDay} key={label.key} scope="col">
              <span aria-hidden="true">{label.short}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr className={styles.weekRow} key={row.key}>
            {row.cells.map((cell) => {
              const date = cell.date;
              if (!date) {
                // oxlint-disable-next-line jsx-a11y/control-has-associated-label -- Days outside the shown month stay blank on purpose.
                return <td className={styles.emptyCell} key={cell.key} />;
              }
              const disabled = isDateOutOfBounds(date, min, max);
              const state = getState(date);
              const attributes = stateAttributes(state, isSameDate(date, today), disabled);
              return (
                <td className={styles.dateCell} key={cell.key} {...attributes}>
                  <button
                    aria-current={isSameDate(date, today) ? "date" : undefined}
                    aria-disabled={disabled || undefined}
                    aria-label={dayFormatter.format(toUtcDate(date))}
                    className={styles.dateButton}
                    data-calendar-date={dateKey(date)}
                    onClick={() => !disabled && onSelect(date)}
                    onKeyDown={handleKeyDown(date)}
                    tabIndex={isSameDate(date, focused) ? 0 : -1}
                    type="button"
                    {...attributes}
                  >
                    <span className={styles.dateContent}>{numberFormatter.format(date.day)}</span>
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function MonthGrid({
  getState,
  listLabel,
  locale,
  max,
  min,
  onSelect,
  optionLabel,
  today,
  year,
}: {
  getState: CellStateResolver;
  listLabel: string;
  locale: string;
  max?: CalendarDate;
  min?: CalendarDate;
  onSelect: (date: CalendarDate) => void;
  optionLabel: (date: CalendarDate) => string;
  today: CalendarDate;
  year: number;
}) {
  const monthFormatter = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });

  return (
    <ul aria-label={listLabel} className={styles.monthGrid}>
      {Array.from({ length: 12 }, (_, index) => {
        const date: CalendarDate = { day: 1, month: index + 1, year };
        const disabled = isMonthOutOfBounds(date, min, max);
        const state = getState(date);
        return (
          <li className={styles.monthItem} key={date.month}>
            <button
              aria-label={optionLabel(date)}
              aria-pressed={state.selected}
              className={styles.monthCell}
              data-calendar-month={`${date.year}-${String(date.month).padStart(2, "0")}`}
              disabled={disabled}
              onClick={() => onSelect(date)}
              type="button"
              {...stateAttributes(state, isSameMonth(date, today), disabled)}
            >
              {monthFormatter.format(toUtcDate(date))}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

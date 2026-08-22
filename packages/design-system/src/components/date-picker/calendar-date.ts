/**
 * Calendar arithmetic for the pickers, kept dependency free.
 *
 * Every helper works on a plain year/month/day triple so nothing in the
 * calendar can drift with a time component or a time zone. Values only become
 * a `Date` at the boundary, where they are pinned to UTC midnight so `Intl`
 * formatting reads the same day the visitor clicked.
 */
export interface CalendarDate {
  day: number;
  month: number;
  year: number;
}

export type WeekDay = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** A Sunday, used to anchor weekday labels without depending on the current date. */
const SUNDAY_ANCHOR: CalendarDate = { day: 7, month: 1, year: 2024 };

export function toUtcDate({ day, month, year }: CalendarDate): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

export function fromUtcDate(date: Date): CalendarDate {
  return { day: date.getUTCDate(), month: date.getUTCMonth() + 1, year: date.getUTCFullYear() };
}

/** Reads a local `Date` as the calendar day the visitor sees on their clock. */
export function fromLocalDate(date: Date): CalendarDate {
  return { day: date.getDate(), month: date.getMonth() + 1, year: date.getFullYear() };
}

/** Renders a calendar day as the matching local `Date`, which callers expect back. */
export function toLocalDate({ day, month, year }: CalendarDate): Date {
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function compareDates(left: CalendarDate, right: CalendarDate): number {
  return left.year - right.year || left.month - right.month || left.day - right.day;
}

export function isSameDate(left?: CalendarDate | null, right?: CalendarDate | null): boolean {
  return Boolean(left && right && compareDates(left, right) === 0);
}

export function isSameMonth(left?: CalendarDate | null, right?: CalendarDate | null): boolean {
  return Boolean(left && right && left.year === right.year && left.month === right.month);
}

export function dateKey({ day, month, year }: CalendarDate): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function addDays(date: CalendarDate, days: number): CalendarDate {
  const shifted = toUtcDate(date);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return fromUtcDate(shifted);
}

/** Clamps the day so that adding a month to the 31st never rolls into the next one. */
export function addMonths(date: CalendarDate, months: number): CalendarDate {
  const total = date.year * 12 + (date.month - 1) + months;
  const year = Math.floor(total / 12);
  const month = total - year * 12 + 1;
  return { day: Math.min(date.day, daysInMonth(year, month)), month, year };
}

export function addYears(date: CalendarDate, years: number): CalendarDate {
  return addMonths(date, years * 12);
}

export function daysInMonth(year: number, month: number): number {
  const probe = new Date(0);
  probe.setUTCFullYear(year, month, 0);
  return probe.getUTCDate();
}

export function startOfMonth(date: CalendarDate): CalendarDate {
  return { day: 1, month: date.month, year: date.year };
}

export function weekDayOf(date: CalendarDate): WeekDay {
  return toUtcDate(date).getUTCDay() as WeekDay;
}

export function startOfWeek(date: CalendarDate, weekStartsOn: WeekDay): CalendarDate {
  return addDays(date, -((weekDayOf(date) - weekStartsOn + 7) % 7));
}

/** Resolves the first weekday of a locale, falling back to Sunday where unknown. */
export function resolveWeekStartsOn(locale: string): WeekDay {
  const info = new Intl.Locale(locale) as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number };
    weekInfo?: { firstDay: number };
  };
  const firstDay = info.getWeekInfo?.().firstDay ?? info.weekInfo?.firstDay;
  // The spec numbers Monday as 1 through Sunday as 7, while `Date` uses 0 for Sunday.
  return firstDay === undefined ? 0 : ((firstDay % 7) as WeekDay);
}

/**
 * Lists the calendar cells of a month, week by week. Days outside the month
 * come back as `null` so they can render as blanks rather than dim numbers.
 */
export function buildMonthWeeks(
  month: CalendarDate,
  weekStartsOn: WeekDay,
): (CalendarDate | null)[][] {
  const first = startOfMonth(month);
  const total = daysInMonth(first.year, first.month);
  const leading = (weekDayOf(first) - weekStartsOn + 7) % 7;
  const weeks = Math.ceil((leading + total) / 7);

  return Array.from({ length: weeks }, (_unusedWeek, week) =>
    Array.from({ length: 7 }, (_unusedDay, index) => {
      const day = week * 7 + index - leading + 1;
      return day >= 1 && day <= total ? { day, month: first.month, year: first.year } : null;
    }),
  );
}

/** Weekday header labels for a locale, ordered from that locale's first day. */
export function weekDayLabels(
  locale: string,
  weekStartsOn: WeekDay,
): { key: string; long: string; short: string }[] {
  const short = new Intl.DateTimeFormat(locale, { timeZone: "UTC", weekday: "short" });
  const long = new Intl.DateTimeFormat(locale, { timeZone: "UTC", weekday: "long" });
  const anchor = addDays(SUNDAY_ANCHOR, weekStartsOn);

  return Array.from({ length: 7 }, (_, index) => {
    const date = toUtcDate(addDays(anchor, index));
    return { key: String(index), long: long.format(date), short: short.format(date) };
  });
}

export function clampDate(
  date: CalendarDate,
  min?: CalendarDate,
  max?: CalendarDate,
): CalendarDate {
  if (min && compareDates(date, min) < 0) return min;
  if (max && compareDates(date, max) > 0) return max;
  return date;
}

export function isDateOutOfBounds(
  date: CalendarDate,
  min?: CalendarDate,
  max?: CalendarDate,
): boolean {
  return Boolean((min && compareDates(date, min) < 0) || (max && compareDates(date, max) > 0));
}

/** A month is unreachable only when every one of its days is out of bounds. */
export function isMonthOutOfBounds(
  month: CalendarDate,
  min?: CalendarDate,
  max?: CalendarDate,
): boolean {
  const first = startOfMonth(month);
  const last = { ...first, day: daysInMonth(first.year, first.month) };
  return Boolean((min && compareDates(last, min) < 0) || (max && compareDates(first, max) > 0));
}

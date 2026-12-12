import { plainDateISO } from "temporal-polyfill/fns/Now";

interface DateRange {
  readonly endDate?: string | null;
  readonly startDate?: string | null;
}

export interface EditableCvDateRange {
  readonly endDate: string | null;
  readonly ongoing?: boolean;
  readonly startDate: string | null;
}

export function editableCvDateRange(range: DateRange | null): EditableCvDateRange {
  return {
    endDate: range?.endDate ?? null,
    ongoing: Boolean(range?.startDate && !range.endDate),
    startDate: range?.startDate ?? null,
  };
}

export function validateCvDateRange({ endDate, ongoing, startDate }: EditableCvDateRange) {
  if (ongoing && !startDate) return "startRequired";
  if ((ongoing && endDate) || (ongoing === false && startDate && !endDate)) return "endMismatch";
  if (startDate && endDate && startDate > endDate) return "reversed";
  return undefined;
}

interface DateRangeFormatOptions {
  readonly durationLabel?: (months: number) => string | null;
  readonly now?: { readonly year: number; readonly month: number };
}

export function formatCertificationDateRange(range: DateRange) {
  if (!range.startDate) return range.endDate ? `– ${range.endDate}` : null;
  return range.endDate ? `${range.startDate} – ${range.endDate}` : range.startDate;
}

export function formatCvDateRange(
  range: DateRange,
  presentLabel: string,
  options: DateRangeFormatOptions = {},
) {
  const parts = formatCvDateRangeParts(range, presentLabel, options);
  if (!parts) return null;
  return parts.duration ? `${parts.dateRange} (${parts.duration})` : parts.dateRange;
}

export function formatCvDateRangeParts(
  range: DateRange,
  presentLabel: string,
  { durationLabel, now = plainDateISO("UTC") }: DateRangeFormatOptions = {},
) {
  if (!range.startDate) {
    return range.endDate ? { dateRange: `– ${range.endDate}`, duration: null } : null;
  }
  const dateRange = `${range.startDate} – ${range.endDate ?? presentLabel}`;
  if (!durationLabel) return { dateRange, duration: null };

  const duration = dateRangeDurationInMonths(range, now);
  if (duration === null || duration <= 0) return { dateRange, duration: null };
  const label = durationLabel(duration);
  return { dateRange, duration: label };
}

export function dateRangeDurationInMonths(
  range: DateRange,
  now: NonNullable<DateRangeFormatOptions["now"]> = plainDateISO("UTC"),
) {
  const startMonth = parseCvMonth(range.startDate);
  const endMonth = range.endDate ? parseCvMonth(range.endDate) : now.year * 12 + now.month - 1;
  if (startMonth === null || endMonth === null || endMonth < startMonth) return null;
  return endMonth - startMonth + 1;
}

export function parseCvMonth(value?: string | null) {
  if (!value) return null;
  const groups = /^(?<year>\d{4})-(?<month>\d{2})$/.exec(value)?.groups;
  if (!groups) return null;
  const month = Number(groups.month);
  if (month < 1 || month > 12) return null;
  return Number(groups.year) * 12 + month - 1;
}

function dateKeys(range: DateRange) {
  return {
    current: range.startDate && !range.endDate ? 1 : 0,
    end: range.endDate ?? "",
    start: range.startDate ?? "",
  };
}

export function compareCvDateRanges(left: DateRange, right: DateRange) {
  const leftKeys = dateKeys(left);
  const rightKeys = dateKeys(right);

  return (
    rightKeys.current - leftKeys.current ||
    rightKeys.end.localeCompare(leftKeys.end) ||
    rightKeys.start.localeCompare(leftKeys.start)
  );
}

export function parsePickerMonth(value?: string | null) {
  const monthIndex = parseCvMonth(value);
  if (monthIndex === null) return undefined;
  return { year: Math.floor(monthIndex / 12), month: (monthIndex % 12) + 1, day: 1 };
}

export function formatPickerMonth({
  year,
  month,
}: {
  readonly year: number;
  readonly month: number;
}) {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;
}

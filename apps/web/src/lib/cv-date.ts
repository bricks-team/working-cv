interface DateRange {
  readonly endDate?: string | null;
  readonly startDate?: string | null;
}

interface DateRangeFormatOptions {
  readonly durationLabel?: (months: number) => string | null;
  readonly now?: Date;
}

export function formatCertificationDateRange(range: DateRange) {
  if (!range.startDate) return null;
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
  { durationLabel, now = new Date() }: DateRangeFormatOptions = {},
) {
  if (!range.startDate) return null;
  const dateRange = `${range.startDate} – ${range.endDate ?? presentLabel}`;
  if (!durationLabel) return { dateRange, duration: null };

  const duration = dateRangeDurationInMonths(range, now);
  if (duration === null || duration <= 0) return { dateRange, duration: null };
  const label = durationLabel(duration);
  return { dateRange, duration: label };
}

export function dateRangeDurationInMonths(range: DateRange, now = new Date()) {
  const startMonth = parseCvMonth(range.startDate);
  const endMonth = range.endDate
    ? parseCvMonth(range.endDate)
    : now.getUTCFullYear() * 12 + now.getUTCMonth();
  if (startMonth === null || endMonth === null || endMonth < startMonth) return null;
  return endMonth - startMonth + 1;
}

export function parseCvMonth(value?: string | null) {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isInteger(year) || month < 1 || month > 12) return null;
  return year * 12 + month - 1;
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

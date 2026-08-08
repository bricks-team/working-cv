interface DateRange {
  readonly endDate?: string | null;
  readonly startDate?: string | null;
}

export function formatCvDateRange(range: DateRange, presentLabel: string) {
  if (!range.startDate) return null;
  return `${range.startDate} – ${range.endDate ?? presentLabel}`;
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

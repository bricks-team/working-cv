interface DateRange {
  readonly endDate?: string | null;
  readonly startDate?: string | null;
}

const DATE_TOKEN_RE = /\b\d{4}(?:-(?:0[1-9]|1[0-2]))?\b/g;
const PRESENT_RE = /(?:present|current|ongoing|현재|진행 중)/i;

export function formatCvDateRange(
  range: DateRange,
  presentLabel: string,
  legacyPeriod?: string | null,
) {
  if (!range.startDate) return legacyPeriod ?? null;
  return `${range.startDate} – ${range.endDate ?? presentLabel}`;
}

function dateKeys(range: DateRange, legacyPeriod?: string | null) {
  if (range.startDate) {
    return {
      current: range.endDate ? 0 : 1,
      end: range.endDate ?? "",
      start: range.startDate,
    };
  }

  const dates = legacyPeriod?.match(DATE_TOKEN_RE) ?? [];
  return {
    current: legacyPeriod && PRESENT_RE.test(legacyPeriod) ? 1 : 0,
    end: dates.at(-1) ?? "",
    start: dates[0] ?? "",
  };
}

export function compareCvDateRanges(
  left: DateRange,
  right: DateRange,
  leftLegacyPeriod?: string | null,
  rightLegacyPeriod?: string | null,
) {
  const leftKeys = dateKeys(left, leftLegacyPeriod);
  const rightKeys = dateKeys(right, rightLegacyPeriod);

  return (
    rightKeys.current - leftKeys.current ||
    rightKeys.end.localeCompare(leftKeys.end) ||
    rightKeys.start.localeCompare(leftKeys.start)
  );
}

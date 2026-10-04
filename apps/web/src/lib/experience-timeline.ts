import { parseCvMonth } from "./cv-date";

interface TimelineRange {
  readonly startDate?: string | null;
  readonly endDate?: string | null;
}

/** Completed ranges end at the month's start; ongoing ranges include the current UTC month. */
export function createExperienceTimeline<T extends TimelineRange>(
  positions: readonly T[],
  now = new Date(),
) {
  const currentMonth = now.getUTCFullYear() * 12 + now.getUTCMonth();
  const ranges = positions.flatMap((position) => {
    const start = parseCvMonth(position.startDate);
    const end = position.endDate == null ? currentMonth : parseCvMonth(position.endDate);
    if (start === null || end === null || (position.endDate != null && end < start)) return [];
    return [{ position, start, end }];
  });
  if (ranges.length === 0) return null;

  const firstYear = Math.floor(Math.min(...ranges.map(({ start }) => start)) / 12);
  const lastYear = Math.floor(
    Math.max(...ranges.map(({ start, end }) => Math.max(start, end))) / 12,
  );
  const rangeStart = firstYear * 12;
  const monthCount = (lastYear + 1) * 12 - rangeStart;
  const offset = (month: number) => ((month - rangeStart) / monthCount) * 100;
  const step = Math.max(1, Math.ceil((lastYear - firstYear) / 4));
  const years = Array.from(
    { length: Math.floor((lastYear - firstYear) / step) + 1 },
    (_, index) => firstYear + index * step,
  );
  if (years.at(-1) !== lastYear) years.push(lastYear);

  return {
    ticks: years.map((year) => ({ year, offset: offset(year * 12) })),
    entries: ranges.map(({ position, start, end }) => ({
      position,
      left: offset(start),
      width: (Math.max(0, end - start + (position.endDate == null ? 1 : 0)) / monthCount) * 100,
    })),
  };
}

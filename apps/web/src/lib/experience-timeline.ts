import { plainDateISO } from "temporal-polyfill/fns/Now";
import { parseCvMonth } from "./cv-date";

interface TimelineRange {
  readonly startDate?: string | null;
  readonly endDate?: string | null;
}

export function createExperienceTimeline<T extends TimelineRange>(
  positions: readonly T[],
  now: { readonly year: number; readonly month: number } = plainDateISO("UTC"),
) {
  const currentMonth = now.year * 12 + now.month - 1;
  const ranges = positions.flatMap((position) => {
    const start = parseCvMonth(position.startDate);
    const end = position.endDate == null ? currentMonth : parseCvMonth(position.endDate);
    if (start === null || end === null || end < start) return [];
    return [{ position, start, end }];
  });
  if (ranges.length === 0) return null;

  const firstYear = Math.floor(Math.min(...ranges.map(({ start }) => start)) / 12);
  const lastMonth = Math.max(...ranges.map(({ end }) => end));
  const lastYear = Math.floor(lastMonth / 12);
  const rangeStart = firstYear * 12;
  const monthCount = lastMonth + 1 - rangeStart;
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
      width: ((end - start + 1) / monthCount) * 100,
    })),
  };
}

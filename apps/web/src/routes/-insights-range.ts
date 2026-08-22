export const INSIGHTS_RANGE_PRESETS = [1, 7, 30] as const;

export type InsightsRangePreset = (typeof INSIGHTS_RANGE_PRESETS)[number];

export interface InsightsRange {
  readonly from: string;
  readonly to: string;
}

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

/** Aggregates are bucketed by UTC day, so every range boundary follows UTC too. */
export function toUtcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** Reads a calendar cell the visitor clicked, which the picker reports in local time. */
export function fromCalendarDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Renders a day key as a local calendar date so the picker highlights the right cell. */
export function toCalendarDate(value: string): Date | null {
  if (!DAY_PATTERN.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(year ?? 0, (month ?? 1) - 1, day ?? 1);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function presetRange(preset: InsightsRangePreset, now: Date): InsightsRange {
  const start = new Date(now);
  start.setUTCDate(start.getUTCDate() - (preset - 1));
  return { from: toUtcDay(start), to: toUtcDay(now) };
}

export function countDays(range: InsightsRange): number {
  const from = Date.parse(`${range.from}T00:00:00.000Z`);
  const to = Date.parse(`${range.to}T00:00:00.000Z`);
  if (Number.isNaN(from) || Number.isNaN(to)) return 0;
  return Math.max(1, Math.round((to - from) / DAY_MS) + 1);
}

/** Fills gaps so a quiet day still reads as zero rather than disappearing. */
export function buildDailySeries(
  days: readonly { day: string; uniques: number; views: number }[],
  range: InsightsRange,
): { day: string; uniques: number; views: number }[] {
  const byDay = new Map(days.map((entry) => [entry.day, entry]));
  const start = Date.parse(`${range.from}T00:00:00.000Z`);
  if (Number.isNaN(start)) return [];

  return Array.from({ length: countDays(range) }, (_, offset) => {
    const day = toUtcDay(new Date(start + offset * DAY_MS));
    return byDay.get(day) ?? { day, uniques: 0, views: 0 };
  });
}

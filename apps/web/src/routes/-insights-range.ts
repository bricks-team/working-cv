export const INSIGHTS_RANGE_PRESETS = ["24h", "7d", "30d"] as const;

export type InsightsRangePreset = (typeof INSIGHTS_RANGE_PRESETS)[number];

/** The rolling window matches what the server keeps in hourly buckets. */
export const ROLLING_WINDOW_HOURS = 24;

export const DEFAULT_INSIGHTS_PRESET: InsightsRangePreset = "24h";

/**
 * Query variables for one reading of the view stats. A rolling window sets
 * `hours` and leaves the day bounds empty; a calendar range does the opposite.
 */
export interface InsightsRange {
  readonly from: string | null;
  readonly hours: number | null;
  readonly to: string | null;
}

interface InsightsDayRange {
  readonly from: string;
  readonly to: string;
}

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

/** Aggregates are bucketed by UTC day, so every range boundary follows UTC too. */
function toUtcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Rolling buckets are keyed by whole UTC hours, matching the server. */
function toUtcHour(date: Date): string {
  return date.toISOString().slice(0, 13);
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

/** An hour bucket is shown in the reader's own time zone, as `HH:00`. */
export function toLocalHourLabel(hour: string): string {
  const parsed = new Date(`${hour}:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? hour : `${pad(parsed.getHours())}:00`;
}

export function presetDays(preset: InsightsRangePreset): number | null {
  return preset === "24h" ? null : Number(preset.slice(0, -1));
}

export function presetRange(preset: InsightsRangePreset, now: Date): InsightsRange {
  const days = presetDays(preset);
  if (days === null) return { from: null, hours: ROLLING_WINDOW_HOURS, to: null };
  const start = new Date(now);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return { from: toUtcDay(start), hours: null, to: toUtcDay(now) };
}

export function dayRange(from: string, to: string): InsightsRange {
  return { from, hours: null, to };
}

export interface InsightsSearch {
  readonly from?: string;
  readonly preset?: InsightsRangePreset;
  readonly to?: string;
}

function readPreset(value: unknown): InsightsRangePreset | undefined {
  return INSIGHTS_RANGE_PRESETS.find((preset) => preset === value);
}

function readDay(value: unknown): string | undefined {
  return typeof value === "string" && DAY_PATTERN.test(value) ? value : undefined;
}

/**
 * The chosen window lives in the address so it survives a reload, the back
 * button and a shared link. Anything unreadable falls back to the default.
 */
export function parseInsightsSearch(search: Record<string, unknown>): InsightsSearch {
  const from = readDay(search.from);
  const to = readDay(search.to);
  if (from && to && from <= to) return { from, to };
  const preset = readPreset(search.preset);
  return preset ? { preset } : {};
}

export function searchRange(search: InsightsSearch, now: Date): InsightsRange {
  return search.from && search.to
    ? dayRange(search.from, search.to)
    : presetRange(search.preset ?? DEFAULT_INSIGHTS_PRESET, now);
}

/** The preset the chips highlight, or null while a calendar range is active. */
export function searchPreset(search: InsightsSearch): InsightsRangePreset | null {
  if (search.from && search.to) return null;
  return search.preset ?? DEFAULT_INSIGHTS_PRESET;
}

/** Narrows a range to its calendar bounds, which only a day range carries. */
export function toDayRange(range: InsightsRange): InsightsDayRange | null {
  return range.from && range.to ? { from: range.from, to: range.to } : null;
}

export function countDays(range: InsightsDayRange): number {
  const from = Date.parse(`${range.from}T00:00:00.000Z`);
  const to = Date.parse(`${range.to}T00:00:00.000Z`);
  if (Number.isNaN(from) || Number.isNaN(to)) return 0;
  return Math.max(1, Math.round((to - from) / DAY_MS) + 1);
}

/** Fills gaps so a quiet day still reads as zero rather than disappearing. */
export function buildDailySeries(
  days: readonly { day: string; uniques: number; views: number }[],
  range: InsightsDayRange,
): { day: string; uniques: number; views: number }[] {
  const byDay = new Map(days.map((entry) => [entry.day, entry]));
  const start = Date.parse(`${range.from}T00:00:00.000Z`);
  if (Number.isNaN(start)) return [];

  return Array.from({ length: countDays(range) }, (_, offset) => {
    const day = toUtcDay(new Date(start + offset * DAY_MS));
    return byDay.get(day) ?? { day, uniques: 0, views: 0 };
  });
}

/** Same gap filling for the rolling window, ending on the hour in progress. */
export function buildHourlySeries(
  hours: readonly { hour: string; uniques: number; views: number }[],
  span: number,
  now: Date,
): { hour: string; uniques: number; views: number }[] {
  const byHour = new Map(hours.map((entry) => [entry.hour, entry]));
  const end = Date.parse(`${toUtcHour(now)}:00:00.000Z`);
  if (Number.isNaN(end)) return [];

  return Array.from({ length: Math.max(1, span) }, (_, offset) => {
    const hour = toUtcHour(new Date(end - (span - 1 - offset) * HOUR_MS));
    return byHour.get(hour) ?? { hour, uniques: 0, views: 0 };
  });
}

export function summarizeInsights<T extends { readonly views: number }>(
  series: readonly T[],
  windowUniques: number,
): {
  peak: T | null;
  repeatViews: number;
  viewsPerVisitor: number;
  windowViews: number;
} {
  let peak: T | null = null;
  let windowViews = 0;
  for (const entry of series) {
    windowViews += entry.views;
    if (entry.views > (peak?.views ?? 0)) peak = entry;
  }
  const uniques = Math.max(0, windowUniques);
  return {
    peak,
    repeatViews: Math.max(0, windowViews - uniques),
    viewsPerVisitor: uniques === 0 ? 0 : windowViews / uniques,
    windowViews,
  };
}

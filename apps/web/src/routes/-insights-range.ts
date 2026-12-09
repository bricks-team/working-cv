import type { CalendarDate } from "@working-cv/design-system";
import { getISO } from "temporal-polyfill/fns/Calendar";
import * as Instant from "temporal-polyfill/fns/Instant";
import { timeZoneId } from "temporal-polyfill/fns/Now";
import * as PlainDate from "temporal-polyfill/fns/PlainDate";
import { toPlainDate } from "temporal-polyfill/fns/ZonedDateTime";

export const INSIGHTS_RANGE_PRESETS = ["24h", "7d", "30d"] as const;

export type InsightsRangePreset = (typeof INSIGHTS_RANGE_PRESETS)[number];

export const ROLLING_WINDOW_HOURS = 24;

const DEFAULT_INSIGHTS_PRESET: InsightsRangePreset = "24h";

export interface InsightsRange {
  readonly from: string | null;
  readonly hours: number | null;
  readonly to: string | null;
}

interface InsightsDayRange {
  readonly from: string;
  readonly to: string;
}

const DAY_PATTERN = /^(?!00\d{2}-)\d{4}-\d{2}-\d{2}$/;
const HOUR_MS = 3_600_000;

export function fromCalendarDate({ year, month, day }: CalendarDate): string {
  return PlainDate.toString(PlainDate.create(year, month, day));
}

export function toCalendarDate(value: string): PlainDate.Record | null {
  if (!DAY_PATTERN.test(value)) return null;
  try {
    return PlainDate.fromString(value, getISO);
  } catch {
    return null;
  }
}

export function toLocalHourLabel(hour: string): string {
  try {
    const { hour: localHour, minute } = Instant.toZonedDateTimeISO(
      Instant.fromString(`${hour}:00:00.000Z`),
      timeZoneId(),
    );
    return `${String(localHour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  } catch {
    return hour;
  }
}

export function presetDays(preset: InsightsRangePreset): number | null {
  return preset === "24h" ? null : Number(preset.slice(0, -1));
}

export function presetRange(preset: InsightsRangePreset, now: Instant.Record): InsightsRange {
  const days = presetDays(preset);
  if (days === null) return { from: null, hours: ROLLING_WINDOW_HOURS, to: null };
  const today = toPlainDate(Instant.toZonedDateTimeISO(now, "UTC"));
  return {
    from: PlainDate.toString(PlainDate.subtractDays(today, days - 1)),
    hours: null,
    to: PlainDate.toString(today),
  };
}

function dayRange(from: string, to: string, now: Instant.Record): InsightsRange {
  const today = PlainDate.toString(toPlainDate(Instant.toZonedDateTimeISO(now, "UTC")));
  const end = to > today ? today : to;
  const earliest = PlainDate.toString(
    PlainDate.subtractDays(PlainDate.fromString(end, getISO), 364),
  );
  const boundedFrom = from > end ? end : from;
  return { from: boundedFrom < earliest ? earliest : boundedFrom, hours: null, to: end };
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
  return typeof value === "string" && toCalendarDate(value) ? value : undefined;
}

export function parseInsightsSearch(search: Record<string, unknown>): InsightsSearch {
  const from = readDay(search.from);
  const to = readDay(search.to);
  if (from && to && from <= to) return { from, to, preset: undefined };
  return { from: undefined, to: undefined, preset: readPreset(search.preset) };
}

export function searchRange(search: InsightsSearch, now: Instant.Record): InsightsRange {
  return search.from && search.to
    ? dayRange(search.from, search.to, now)
    : presetRange(search.preset ?? DEFAULT_INSIGHTS_PRESET, now);
}

export function searchPreset(search: InsightsSearch): InsightsRangePreset | null {
  if (search.from && search.to) return null;
  return search.preset ?? DEFAULT_INSIGHTS_PRESET;
}

export function toDayRange(range: InsightsRange): InsightsDayRange | null {
  return range.from && range.to ? { from: range.from, to: range.to } : null;
}

export function countDays(range: InsightsDayRange): number {
  const from = toCalendarDate(range.from);
  const to = toCalendarDate(range.to);
  if (!from || !to) return 0;
  return Math.min(365, Math.max(1, PlainDate.diffDays(from, to) + 1));
}

export function buildDailySeries(
  days: readonly { day: string; uniques: number; views: number }[],
  range: InsightsDayRange,
): { day: string; uniques: number; views: number }[] {
  const byDay = new Map(days.map((entry) => [entry.day, entry]));
  const start = toCalendarDate(range.from);
  if (!start) return [];

  return Array.from({ length: countDays(range) }, (_, offset) => {
    const day = PlainDate.toString(PlainDate.addDays(start, offset));
    return byDay.get(day) ?? { day, uniques: 0, views: 0 };
  });
}

export function buildHourlySeries(
  hours: readonly { hour: string; uniques: number; views: number }[],
  span: number,
  now: Instant.Record,
): { hour: string; uniques: number; views: number }[] {
  const byHour = new Map(hours.map((entry) => [entry.hour, entry]));
  const end = Math.floor(now.epochMilliseconds / HOUR_MS) * HOUR_MS;

  return Array.from({ length: Math.max(1, span) }, (_, offset) => {
    const hour = Instant.toString(
      Instant.fromEpochMilliseconds(end - (span - 1 - offset) * HOUR_MS),
    ).slice(0, 13);
    return byHour.get(hour) ?? { hour, uniques: 0, views: 0 };
  });
}

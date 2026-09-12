import { describe, expect, it } from "vitest";
import {
  buildDailySeries,
  buildHourlySeries,
  countDays,
  parseInsightsSearch,
  presetRange,
  searchPreset,
  searchRange,
  summarizeInsights,
  toCalendarDate,
  toLocalHourLabel,
} from "./-insights-range";

describe("daily view series", () => {
  it("fills quiet days with zero so the range keeps a stable length", () => {
    const series = buildDailySeries([{ day: "2026-08-22", uniques: 2, views: 5 }], {
      from: "2026-08-20",
      to: "2026-08-22",
    });

    expect(series).toEqual([
      { day: "2026-08-20", uniques: 0, views: 0 },
      { day: "2026-08-21", uniques: 0, views: 0 },
      { day: "2026-08-22", uniques: 2, views: 5 },
    ]);
  });

  it("keeps the range anchored to its bounds when there is no data at all", () => {
    const series = buildDailySeries([], { from: "2025-12-31", to: "2026-01-01" });

    expect(series.map((entry) => entry.day)).toEqual(["2025-12-31", "2026-01-01"]);
  });
});

describe("range presets", () => {
  it("anchors every preset to the current UTC day", () => {
    const now = new Date("2026-03-10T23:30:00.000Z");

    expect(presetRange("7d", now)).toEqual({ from: "2026-03-04", hours: null, to: "2026-03-10" });
    expect(presetRange("30d", now)).toEqual({ from: "2026-02-09", hours: null, to: "2026-03-10" });
  });

  it("asks for a rolling window instead of day bounds", () => {
    expect(presetRange("24h", new Date("2026-03-10T23:30:00.000Z"))).toEqual({
      from: null,
      hours: 24,
      to: null,
    });
  });

  it("counts inclusive days across a month boundary", () => {
    expect(countDays({ from: "2026-02-27", to: "2026-03-02" })).toBe(4);
    expect(countDays({ from: "2026-03-02", to: "2026-03-02" })).toBe(1);
  });
});

describe("hourly view series", () => {
  const now = new Date("2026-03-10T05:41:00.000Z");

  it("ends on the hour in progress and pads the quiet hours", () => {
    const series = buildHourlySeries([{ hour: "2026-03-10T04", uniques: 1, views: 3 }], 3, now);

    expect(series).toEqual([
      { hour: "2026-03-10T03", uniques: 0, views: 0 },
      { hour: "2026-03-10T04", uniques: 1, views: 3 },
      { hour: "2026-03-10T05", uniques: 0, views: 0 },
    ]);
  });

  it("labels an hour bucket in the reader's own time zone", () => {
    const local = new Date("2026-03-10T05:00:00.000Z").getHours();

    expect(toLocalHourLabel("2026-03-10T05")).toBe(`${String(local).padStart(2, "0")}:00`);
  });
});

describe("insight details", () => {
  it("derives engagement and the busiest bucket from the selected window", () => {
    expect(
      summarizeInsights(
        [
          { label: "09:00", views: 2 },
          { label: "10:00", views: 5 },
          { label: "11:00", views: 1 },
        ],
        4,
      ),
    ).toEqual({
      peak: { label: "10:00", views: 5 },
      repeatViews: 4,
      viewsPerVisitor: 2,
      windowViews: 8,
    });
  });

  it("keeps an empty window finite and without a false peak", () => {
    expect(summarizeInsights([{ label: "09:00", views: 0 }], 0)).toEqual({
      peak: null,
      repeatViews: 0,
      viewsPerVisitor: 0,
      windowViews: 0,
    });
  });
});

describe("calendar parsing", () => {
  it("rejects values that are not day keys", () => {
    expect(toCalendarDate("2026-3-2")).toBeNull();
    expect(toCalendarDate("")).toBeNull();
  });

  it("reads a day key as the matching local calendar date", () => {
    const parsed = toCalendarDate("2026-03-02");

    expect(parsed?.getFullYear()).toBe(2026);
    expect(parsed?.getMonth()).toBe(2);
    expect(parsed?.getDate()).toBe(2);
  });
});

describe("insights search parameters", () => {
  it("keeps a readable preset so a reload restores the same window", () => {
    expect(parseInsightsSearch({ preset: "24h" })).toEqual({ preset: "24h" });
    expect(searchPreset({ preset: "24h" })).toBe("24h");
    expect(searchRange({ preset: "24h" }, new Date("2026-08-22T12:00:00.000Z"))).toEqual({
      from: null,
      hours: 24,
      to: null,
    });
  });

  it("keeps a calendar range and reads it back as a custom window", () => {
    const search = parseInsightsSearch({ from: "2026-08-01", to: "2026-08-10" });

    expect(search).toEqual({ from: "2026-08-01", to: "2026-08-10" });
    expect(searchPreset(search)).toBeNull();
    expect(searchRange(search, new Date("2026-08-22T12:00:00.000Z"))).toEqual({
      from: "2026-08-01",
      hours: null,
      to: "2026-08-10",
    });
  });

  it("falls back to the default window when the address cannot be read", () => {
    expect(parseInsightsSearch({ preset: "99d" })).toEqual({});
    expect(parseInsightsSearch({ from: "2026-08-10", to: "2026-08-01" })).toEqual({});
    expect(parseInsightsSearch({ from: "not-a-day", to: "2026-08-01" })).toEqual({});
    expect(searchPreset({})).toBe("24h");
  });
});

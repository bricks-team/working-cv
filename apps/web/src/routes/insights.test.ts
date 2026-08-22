import { describe, expect, it } from "vitest";
import { buildDailySeries, countDays, presetRange, toCalendarDate } from "./-insights-range";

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

    expect(presetRange(1, now)).toEqual({ from: "2026-03-10", to: "2026-03-10" });
    expect(presetRange(7, now)).toEqual({ from: "2026-03-04", to: "2026-03-10" });
    expect(presetRange(30, now)).toEqual({ from: "2026-02-09", to: "2026-03-10" });
  });

  it("counts inclusive days across a month boundary", () => {
    expect(countDays({ from: "2026-02-27", to: "2026-03-02" })).toBe(4);
    expect(countDays({ from: "2026-03-02", to: "2026-03-02" })).toBe(1);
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

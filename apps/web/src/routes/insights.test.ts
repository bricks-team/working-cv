import { describe, expect, it } from "vitest";
import { buildDailySeries } from "./insights";

describe("daily view series", () => {
  it("fills quiet days with zero so the window keeps a stable length", () => {
    const series = buildDailySeries(
      [{ day: "2026-08-22", uniques: 2, views: 5 }],
      3,
      new Date("2026-08-22T10:00:00.000Z"),
    );

    expect(series).toEqual([
      { day: "2026-08-20", uniques: 0, views: 0 },
      { day: "2026-08-21", uniques: 0, views: 0 },
      { day: "2026-08-22", uniques: 2, views: 5 },
    ]);
  });

  it("keeps the window anchored to today when there is no data at all", () => {
    const series = buildDailySeries([], 2, new Date("2026-01-01T00:00:00.000Z"));

    expect(series.map((entry) => entry.day)).toEqual(["2025-12-31", "2026-01-01"]);
  });
});

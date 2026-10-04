import { describe, expect, it } from "vitest";
import { createExperienceTimeline } from "./experience-timeline";

const now = new Date("2026-08-15T00:00:00Z");

describe("experience timeline", () => {
  it("places year labels at January and includes the current UTC month", () => {
    const timeline = createExperienceTimeline(
      [
        { startDate: "2025-01", endDate: "2025-06" },
        { startDate: "2026-01", endDate: null },
      ],
      now,
    );
    expect(timeline?.ticks).toEqual([
      { year: 2025, offset: 0 },
      { year: 2026, offset: 50 },
    ]);
    expect(timeline?.entries[0]?.left).toBe(0);
    expect(timeline?.entries[0]?.width).toBeCloseTo((100 * 5) / 24);
    expect(timeline?.entries[1]?.left).toBe(50);
    expect(timeline?.entries[1]?.width).toBeCloseTo(100 / 3);
  });

  it("meets at the shared month and gives same-month completed work zero width", () => {
    const timeline = createExperienceTimeline(
      [
        { startDate: "2026-01", endDate: "2026-06" },
        { startDate: "2026-06", endDate: "2026-12" },
        { startDate: "2026-06", endDate: "2026-06" },
      ],
      now,
    );
    if (!timeline) throw new Error("Expected timeline");
    const [earlier, later, brief] = timeline.entries;
    if (!earlier || !later || !brief) throw new Error("Expected all positions");
    expect(earlier.left + earlier.width).toBeCloseTo(later.left);
    expect(brief.width).toBe(0);
    expect(timeline.ticks).toEqual([{ year: 2026, offset: 0 }]);
  });

  it("omits missing, malformed and reversed ranges", () => {
    expect(
      createExperienceTimeline(
        [
          {},
          { startDate: "2026" },
          { startDate: "2026-13" },
          { startDate: "2026-01", endDate: "invalid" },
          { startDate: "2026-06", endDate: "2026-01" },
        ],
        now,
      ),
    ).toBeNull();
  });

  it("preserves future positions without claiming elapsed work or producing non-finite geometry", () => {
    const position = { startDate: "2027-01" };
    expect(createExperienceTimeline([position], now)).toEqual({
      entries: [{ position, left: 0, width: 0 }],
      ticks: [{ year: 2027, offset: 0 }],
    });
  });

  it("keeps multi-decade ticks bounded, ordered and inside the chart", () => {
    const timeline = createExperienceTimeline([{ startDate: "1980-01", endDate: "2026-06" }], now);
    if (!timeline) throw new Error("Expected timeline");
    expect(timeline.ticks.map(({ year }) => year)).toEqual([1980, 1992, 2004, 2016, 2026]);
    expect(timeline.ticks.every(({ offset }) => offset >= 0 && offset < 100)).toBe(true);
  });

  it("matches an enumerated calendar oracle at every monthly handoff", () => {
    const months: string[] = [];
    for (let year = 1999; year <= 2026; year++) {
      for (let month = 1; month <= 12; month++)
        months.push(`${year}-${String(month).padStart(2, "0")}`);
    }
    const positions = months
      .slice(0, -1)
      .map((startDate, index) => ({ startDate, endDate: months[index + 1] }));
    const timeline = createExperienceTimeline(positions, now);
    if (!timeline) throw new Error("Expected timeline");
    expect(timeline.entries).toHaveLength(positions.length);
    for (const [index, entry] of timeline.entries.entries()) {
      expect(entry.position).toBe(positions[index]);
      expect(entry.left).toBeCloseTo((index / months.length) * 100);
      expect(entry.width).toBeCloseTo(100 / months.length);
      const next = timeline.entries[index + 1];
      if (next) expect(entry.left + entry.width).toBeCloseTo(next.left);
    }
  });
});

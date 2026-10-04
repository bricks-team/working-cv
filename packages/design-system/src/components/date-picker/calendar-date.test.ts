import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  addYears,
  buildMonthWeeks,
  clampDate,
  compareDates,
  fromLocalDate,
  isDateOutOfBounds,
  isMonthOutOfBounds,
  startOfWeek,
  toLocalDate,
  toUtcDate,
  type WeekDay,
} from "./calendar-date";

describe("calendar arithmetic", () => {
  it.each([
    [{ year: 2024, month: 1, day: 31 }, 1, { year: 2024, month: 2, day: 29 }],
    [{ year: 2100, month: 1, day: 31 }, 1, { year: 2100, month: 2, day: 28 }],
    [{ year: 2000, month: 3, day: 31 }, -1, { year: 2000, month: 2, day: 29 }],
    [{ year: 2026, month: 1, day: 31 }, -13, { year: 2024, month: 12, day: 31 }],
  ])("clamps month shifts from %j by %i", (date, offset, expected) => {
    expect(addMonths(date, offset)).toEqual(expected);
  });

  it("clamps a leap anniversary and preserves early years at Date boundaries", () => {
    expect(addYears({ year: 2024, month: 2, day: 29 }, 1)).toEqual({
      year: 2025,
      month: 2,
      day: 28,
    });
    const early = { year: 42, month: 3, day: 12 };
    expect(toUtcDate(early).toISOString()).toBe("0042-03-12T00:00:00.000Z");
    expect(fromLocalDate(toLocalDate(early))).toEqual(early);
  });

  it("moves through leap days and year boundaries without losing the calendar date", () => {
    expect(addDays({ year: 2000, month: 2, day: 28 }, 2)).toEqual({ year: 2000, month: 3, day: 1 });
    expect(addDays({ year: 2100, month: 3, day: 1 }, -1)).toEqual({
      year: 2100,
      month: 2,
      day: 28,
    });
    expect(addDays({ year: 2026, month: 1, day: 1 }, -1)).toEqual({
      year: 2025,
      month: 12,
      day: 31,
    });
    expect(startOfWeek({ year: 2026, month: 1, day: 1 }, 1)).toEqual({
      year: 2025,
      month: 12,
      day: 29,
    });
  });

  it("treats bounds as inclusive and keeps partially selectable months reachable", () => {
    const min = { year: 2026, month: 2, day: 10 };
    const max = { year: 2026, month: 3, day: 5 };
    expect(isDateOutOfBounds(min, min, max)).toBe(false);
    expect(isDateOutOfBounds(max, min, max)).toBe(false);
    expect(isDateOutOfBounds(addDays(min, -1), min, max)).toBe(true);
    expect(clampDate(addDays(max, 1), min, max)).toEqual(max);
    expect(clampDate(addDays(min, -1), min, max)).toEqual(min);
    expect(compareDates(min, max)).toBeLessThan(0);
    expect(isMonthOutOfBounds({ ...min, day: 1 }, min, max)).toBe(false);
    expect(isMonthOutOfBounds({ ...max, day: 31 }, min, max)).toBe(false);
    expect(isMonthOutOfBounds(addMonths(min, -1), min, max)).toBe(true);
    expect(isMonthOutOfBounds(addMonths(max, 1), min, max)).toBe(true);
  });

  it("matches the Gregorian 400-year cycle for every first weekday", () => {
    const failures: string[] = [];
    let weekday = 6;
    for (let year = 2000; year < 2400; year++) {
      const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
      const lengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      for (const [index, count] of lengths.entries()) {
        for (let first = 0; first < 7; first++) {
          const weeks = buildMonthWeeks({ year, month: index + 1, day: 1 }, first as WeekDay);
          const expected = Array.from(
            { length: (weekday - first + 7) % 7 },
            () => null as number | null,
          );
          for (let day = 1; day <= count; day++) expected.push(day);
          while (expected.length % 7) expected.push(null);
          const actual = weeks.flat().map((date) => date?.day ?? null);
          if (
            JSON.stringify(actual) !== JSON.stringify(expected) ||
            weeks.some((week) => week.length !== 7) ||
            weeks.flat().some((date) => date && (date.year !== year || date.month !== index + 1))
          ) {
            failures.push(`${year}-${index + 1}:${first}`);
          }
        }
        weekday = (weekday + count) % 7;
      }
    }
    expect(failures).toEqual([]);
    expect(weekday).toBe(6);
  });
});

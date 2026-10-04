import { describe, expect, it } from "vitest";
import {
  compareCvDateRanges,
  formatCertificationDateRange,
  dateRangeDurationInMonths,
  formatCvDateRange,
  formatCvDateRangeParts,
} from "./cv-date";

describe("CV date ranges", () => {
  it("shows only the issue month for certifications without expiration", () => {
    expect(formatCertificationDateRange({ startDate: "2026-07", endDate: null })).toBe("2026-07");
    expect(formatCertificationDateRange({ startDate: "2026-07" })).toBe("2026-07");
    expect(formatCertificationDateRange({ startDate: "2026-07", endDate: "2028-07" })).toBe(
      "2026-07 – 2028-07",
    );
    expect(formatCertificationDateRange({})).toBeNull();
  });

  it("formats structured ranges", () => {
    expect(formatCvDateRange({ endDate: "2025-06", startDate: "2024-01" }, "Present")).toBe(
      "2024-01 – 2025-06",
    );
    expect(formatCvDateRange({ startDate: "2024-01" }, "Present")).toBe("2024-01 – Present");
    expect(formatCvDateRange({}, "Present")).toBeNull();
  });

  it("includes calendar-month duration for completed and current ranges", () => {
    const now = new Date("2026-08-09T00:00:00.000Z");
    const durationLabel = (months: number) => `${months} months`;

    expect(
      formatCvDateRange({ endDate: "2026-06", startDate: "2025-05" }, "Present", {
        durationLabel,
        now,
      }),
    ).toBe("2025-05 – 2026-06 (14 months)");
    expect(formatCvDateRange({ startDate: "2026-05" }, "Present", { durationLabel, now })).toBe(
      "2026-05 – Present (4 months)",
    );
    expect(
      formatCvDateRange({ endDate: "2026-05", startDate: "2026-05" }, "Present", {
        durationLabel: () => null,
        now,
      }),
    ).toBe("2026-05 – 2026-05");
    expect(dateRangeDurationInMonths({ endDate: "2025-01", startDate: "2025-03" }, now)).toBeNull();
    expect(dateRangeDurationInMonths({ endDate: "invalid", startDate: "2025-03" }, now)).toBeNull();
  });

  it("exposes date and duration as separate presentation parts", () => {
    const now = new Date("2026-08-09T00:00:00.000Z");

    expect(
      formatCvDateRangeParts({ endDate: "2026-06", startDate: "2025-05" }, "Present", {
        durationLabel: (months) => `${months} months`,
        now,
      }),
    ).toEqual({ dateRange: "2025-05 – 2026-06", duration: "14 months" });
    expect(formatCvDateRangeParts({}, "Present")).toBeNull();
  });

  it("sorts current ranges first and completed ranges by latest end and start dates", () => {
    expect(
      [
        { endDate: "2023-12", startDate: "2023-01" },
        { endDate: "2025-01", startDate: "2024-01" },
        { endDate: null, startDate: "2022-01" },
      ].sort(compareCvDateRanges),
    ).toEqual([
      { endDate: null, startDate: "2022-01" },
      { endDate: "2025-01", startDate: "2024-01" },
      { endDate: "2023-12", startDate: "2023-01" },
    ]);
  });
});

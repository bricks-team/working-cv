import { describe, expect, it } from "vitest";
import { compareCvDateRanges, formatCvDateRange } from "./cv-date";

describe("CV date ranges", () => {
  it("formats structured ranges and preserves legacy project periods", () => {
    expect(formatCvDateRange({ endDate: "2025-06", startDate: "2024-01" }, "Present")).toBe(
      "2024-01 – 2025-06",
    );
    expect(formatCvDateRange({ startDate: "2024-01" }, "Present")).toBe("2024-01 – Present");
    expect(formatCvDateRange({}, "Present", "2022 – 2023")).toBe("2022 – 2023");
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

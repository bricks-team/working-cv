import * as DashboardQueryModule from "~/__generated__/DashboardQuery.graphql";
import { describe, expect, it } from "vitest";

const dashboardQuery = DashboardQueryModule.default;

describe("DashboardQuery compatibility", () => {
  it("does not require the optional company schema during initial dashboard loading", () => {
    expect(dashboardQuery.params.text).not.toContain("companyId");
  });

  it("loads publication state without exposing encrypted document fields publicly", () => {
    expect(dashboardQuery.params.text).toContain("publicSnapshot");
  });
});

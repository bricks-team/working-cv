import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { DashboardPanelSkeleton, InsightsPanelSkeleton } from "./dashboard-skeleton";

it("renders every fixed profile settings row while loading", () => {
  render(<DashboardPanelSkeleton activeSection="settings" />);

  expect(document.querySelectorAll("[data-dashboard-settings-row-skeleton]")).toHaveLength(11);
});

it("mirrors the loaded insights panel structure while loading", () => {
  render(
    <InsightsPanelSkeleton
      columns={["Hour", "Views", "Visitors"]}
      emptyLabel="No views yet"
      heading="CV insights"
      ranges={["24 hours", "7 days", "30 days", "Custom"]}
      window="24 hours"
    />,
  );

  expect(document.querySelectorAll("[data-insights-summary-card]")).toHaveLength(3);
  expect(document.querySelectorAll("th")).toHaveLength(3);
  expect(document.querySelectorAll("tbody tr")).toHaveLength(1);
  expect(document.querySelector("td")?.getAttribute("colspan")).toBe("3");
});

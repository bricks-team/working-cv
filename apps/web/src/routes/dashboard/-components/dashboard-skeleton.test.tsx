import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import {
  DashboardPanelSkeleton,
  DashboardSkeleton,
  InsightsPanelSkeleton,
} from "./dashboard-skeleton";
import { getDashboardShellActions } from "./dashboard-shell-config";

it("renders every fixed profile settings row while loading", () => {
  render(<DashboardPanelSkeleton activeSection="settings" />);

  expect(document.querySelectorAll("[data-dashboard-settings-row-skeleton]")).toHaveLength(11);
});

it("mirrors the loaded insights panel structure while loading", () => {
  render(
    <InsightsPanelSkeleton
      columns={["Hour", "Views", "Visitors", "Views / visitor"]}
      details={["Views per visitor", "Repeat views", "Most viewed time"]}
      emptyLabel="No views yet"
      heading="CV insights"
      ranges={["24 hours", "7 days", "30 days", "Custom"]}
    />,
  );

  expect(document.querySelectorAll("[data-insights-summary-card]")).toHaveLength(3);
  expect(document.querySelectorAll("[data-insights-detail-metric]")).toHaveLength(3);
  expect(document.querySelectorAll("th")).toHaveLength(4);
  expect(document.querySelectorAll("tbody tr")).toHaveLength(1);
  expect(document.querySelector("td")?.getAttribute("colspan")).toBe("4");
});

it("gives the side navigation one placeholder per real link", () => {
  render(
    <DashboardSkeleton
      handle="dev-user"
      loadingLabel="Loading"
      published
      sectionsLabel="CV content"
    />,
  );

  expect(document.querySelectorAll("[data-dashboard-skeleton-navigation-item]")).toHaveLength(
    getDashboardShellActions().length + 3,
  );
  expect(document.querySelectorAll("[data-dashboard-skeleton-account]")).toHaveLength(1);
});

it("draws one list placeholder per remembered item", () => {
  render(<DashboardPanelSkeleton activeSection="positions" listItemCount={5} />);

  expect(document.querySelectorAll("[data-dashboard-list-item-skeleton]")).toHaveLength(5);
});

it("falls back to the empty list card when nothing was remembered", () => {
  render(<DashboardPanelSkeleton activeSection="educations" listItemCount={0} />);

  expect(document.querySelectorAll("[data-dashboard-list-item-skeleton]")).toHaveLength(1);
  expect(document.querySelector("[data-dashboard-list-card]")?.className).toContain(
    "sm:h-dimension-16",
  );
});

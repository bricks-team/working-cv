import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { DashboardPanelSkeleton } from "./dashboard-skeleton";

it("renders every fixed profile settings row while loading", () => {
  render(<DashboardPanelSkeleton activeSection="settings" />);

  expect(document.querySelectorAll("[data-dashboard-settings-row-skeleton]")).toHaveLength(11);
});

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardSkeleton } from "../dashboard-skeleton";

describe("DashboardSkeleton", () => {
  it("exposes loading status and both responsive landmarks", () => {
    render(<DashboardSkeleton loadingLabel="Loading dashboard" sectionsLabel="CV sections" />);

    expect(screen.getByRole("navigation", { name: "CV sections" })).toBeVisible();
    expect(screen.getByRole("banner")).toBeVisible();
    expect(screen.getByRole("status", { name: "Loading dashboard" })).toBeInTheDocument();
  });
});

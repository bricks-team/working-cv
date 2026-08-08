import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const pendingQuery = new Promise<never>(() => undefined);

vi.mock("react-relay", () => ({
  useLazyLoadQuery: () => {
    throw pendingQuery;
  },
}));

vi.mock("../encrypted-dashboard-editor", () => ({
  EncryptedDashboardEditor: () => null,
}));

vi.mock("~/paraglide/messages", () => ({
  m: {
    dashboard_loading: () => "Loading dashboard",
    dashboard_sections: () => "CV sections",
    profile_form_add_link: () => "Add link",
    profile_form_avatar_choose: () => "Choose image",
    profile_form_save_profile: () => "Save profile",
    profile_form_skills_placeholder: () => "e.g. React, PostgreSQL, AWS",
  },
}));

import { DashboardRoot } from "../dashboard-root";

describe("DashboardRoot", () => {
  it("shows the dashboard skeleton while the initial query is pending", () => {
    render(<DashboardRoot activeSection="profile" handle="alex" userId="user-1" />);

    expect(screen.getByRole("status", { name: "Loading dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "CV sections" })).toBeInTheDocument();
  });
});

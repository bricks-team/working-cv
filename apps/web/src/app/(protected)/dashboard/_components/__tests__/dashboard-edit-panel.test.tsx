import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => () =>
        String(key)
          .replace(/^dashboard_/, "")
          .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()),
    },
  ),
}));

vi.mock("../profile-form", () => ({ ProfileForm: () => <div>Profile form</div> }));

import { DashboardEditPanel } from "../dashboard-edit-panel";

describe("DashboardEditPanel", () => {
  it("keeps an accessible section title without a redundant visual header", () => {
    render(
      <DashboardEditPanel
        actions={{
          addPosition: vi.fn(),
          addProject: vi.fn(),
          deletePosition: vi.fn(),
          deleteProject: vi.fn(),
          reorderPositions: vi.fn(),
          reorderProjects: vi.fn(),
          saveProfile: vi.fn(),
          updatePosition: vi.fn(),
          updateProject: vi.fn(),
        }}
        activeSection="profile"
        onPublicationChange={vi.fn()}
        onUsernameChange={vi.fn()}
        positions={[]}
        profile={null}
        published={false}
        projects={[]}
        username="alex"
      />,
    );

    expect(screen.getByRole("heading", { name: "editProfile" })).toHaveClass("sr-only");
    expect(screen.queryByText("actionsProfileDescription")).not.toBeInTheDocument();
    expect(screen.getByText("Profile form")).toBeInTheDocument();
  });
});

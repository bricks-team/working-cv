import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => {
        if (key === "cv_duration_months") {
          return ({ months }: { months: number }) => `${months} mos`;
        }
        if (key === "cv_duration_years") {
          return ({ years }: { years: number }) => `${years} yr`;
        }
        if (key === "cv_duration_years_months") {
          return ({ months, years }: { months: number; years: number }) =>
            `${years} yr ${months} mos`;
        }
        return () =>
          String(key)
            .replace(/^dashboard_/, "")
            .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
      },
    },
  ),
}));

vi.mock("./profile-form", () => ({ ProfileForm: () => <div>Profile form</div> }));
vi.mock("./profile-settings-form", () => ({
  ProfileSettingsForm: () => <div>Profile settings form</div>,
}));
vi.mock("./experience-timeline-setting", () => ({
  ExperienceTimelineSetting: () => <div>Experience timeline setting</div>,
}));

import { DashboardEditPanel } from "./dashboard-edit-panel";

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
          setExperienceTimelineVisibility: vi.fn(),
          updatePosition: vi.fn(),
          updateProject: vi.fn(),
        }}
        activeSection="profile"
        onExportPdf={vi.fn()}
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

  it("renders profile settings as a separate dashboard section", async () => {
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
          setExperienceTimelineVisibility: vi.fn(),
          updatePosition: vi.fn(),
          updateProject: vi.fn(),
        }}
        activeSection="settings"
        onExportPdf={vi.fn()}
        onPublicationChange={vi.fn()}
        onUsernameChange={vi.fn()}
        positions={[]}
        profile={null}
        published={false}
        projects={[]}
        username="alex"
      />,
    );

    expect(screen.getByRole("heading", { name: "profileSettings" })).toHaveClass("sr-only");
    expect(await screen.findByText("Profile settings form")).toBeInTheDocument();
  });

  it("shows date and supporting metadata for experience and projects", () => {
    const actions = {
      addPosition: vi.fn(),
      addProject: vi.fn(),
      deletePosition: vi.fn(),
      deleteProject: vi.fn(),
      reorderPositions: vi.fn(),
      reorderProjects: vi.fn(),
      saveProfile: vi.fn(),
      setExperienceTimelineVisibility: vi.fn(),
      updatePosition: vi.fn(),
      updateProject: vi.fn(),
    };
    const { rerender } = render(
      <DashboardEditPanel
        actions={actions}
        activeSection="positions"
        onExportPdf={vi.fn()}
        onPublicationChange={vi.fn()}
        onUsernameChange={vi.fn()}
        positions={[
          {
            company: "Analytical Engines",
            endDate: null,
            employmentType: "internship",
            id: "position-1",
            location: "London",
            role: "Engineer",
            showInCv: true,
            startDate: "2024-01",
          },
        ]}
        profile={null}
        published={false}
        projects={[]}
        username="alex"
      />,
    );

    expect(
      screen.getByText("Analytical Engines · employmentTypeInternship · London"),
    ).toBeVisible();
    expect(screen.getByText(/^2024-01 – cvPresent \(\d+ yr(?: \d+ mos)?\)$/)).toBeVisible();
    expect(screen.getByText("Experience timeline setting")).toBeVisible();

    rerender(
      <DashboardEditPanel
        actions={actions}
        activeSection="projects"
        onExportPdf={vi.fn()}
        onPublicationChange={vi.fn()}
        onUsernameChange={vi.fn()}
        positions={[]}
        profile={null}
        published={false}
        projects={[
          {
            endDate: "2025-06",
            id: "project-1",
            kind: "Open source",
            showInCv: true,
            startDate: "2025-01",
            title: "Compiler",
          },
        ]}
        username="alex"
      />,
    );

    expect(screen.getByText("Open source")).toBeVisible();
    expect(screen.getByText("2025-01 – 2025-06 (6 mos)")).toBeVisible();
  });
});

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const imageApi = vi.hoisted(() => ({
  remove: vi.fn().mockResolvedValue(undefined),
  upload: vi.fn().mockResolvedValue("new-image"),
}));
vi.mock("~/lib/browser-api/client", () => ({
  cvImageUrl: (id: string) => `https://api.test/${id}`,
  removeCvImage: imageApi.remove,
  uploadCvImage: imageApi.upload,
}));
vi.mock("./cv-gallery-image", () => ({
  processCvGalleryImage: async (file: File) => ({ file, width: 100, height: 100 }),
}));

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
  it("preserves existing images after a failed save and retains new images when only publication fails", async () => {
    imageApi.remove.mockClear();
    const user = userEvent.setup();
    const updateProject = vi
      .fn()
      .mockResolvedValueOnce({ draftSaved: false, publicationSynced: false })
      .mockResolvedValueOnce({ draftSaved: true, publicationSynced: false });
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
      updateProject,
    };
    const { container } = render(
      <DashboardEditPanel
        actions={actions}
        activeSection="projects"
        onUsernameChange={vi.fn()}
        positions={[]}
        profile={null}
        projects={[
          {
            id: "project-1",
            title: "Portfolio",
            showInCv: true,
            images: [{ id: "old-image", width: 100, height: 100 }],
          },
        ]}
        username="alex"
      />,
    );
    await user.click(screen.getByRole("button", { name: "edit Portfolio" }));
    await user.click(await screen.findByRole("button", { name: "cvGalleryRemove" }));
    const form = screen.getByRole("dialog").querySelector("form");
    if (!form) throw new Error("Expected the project form");
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (!submit) throw new Error("Expected the save button");
    await user.click(submit);
    await waitFor(() => expect(updateProject).toHaveBeenCalledTimes(1));
    expect(imageApi.remove).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error("Expected the image input");
    await user.upload(input, new File(["image"], "image.png", { type: "image/png" }));
    await waitFor(() => expect(form.querySelector('img[src^="blob:"]')).not.toBeNull());
    await user.click(submit);
    await waitFor(() => expect(updateProject).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(imageApi.remove).toHaveBeenCalledWith("old-image"));
    expect(imageApi.remove).not.toHaveBeenCalledWith("new-image");
    expect(container.querySelector("[role=dialog]")).toBeNull();
  });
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
        onUsernameChange={vi.fn()}
        positions={[]}
        profile={null}
        projects={[]}
        username="alex"
      />,
    );

    expect(screen.getByRole("heading", { name: "editProfile" })).toBeInTheDocument();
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
        onUsernameChange={vi.fn()}
        positions={[]}
        profile={null}
        projects={[]}
        username="alex"
      />,
    );

    expect(screen.getByRole("heading", { name: "profileSettings" })).toBeInTheDocument();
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
        onUsernameChange={vi.fn()}
        positions={[]}
        profile={null}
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

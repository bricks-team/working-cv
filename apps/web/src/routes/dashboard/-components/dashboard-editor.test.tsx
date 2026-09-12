import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  navigate: vi.fn(),
}));

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy({}, { get: (_, key) => () => String(key) }),
}));

vi.mock("react-relay", () => ({
  graphql: () => null,
  useMutation: () => [vi.fn()],
}));

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => state.navigate,
}));

vi.mock("~/hooks/use-cv-mutations", () => ({
  useCvMutations: () => ({
    addCertification: vi.fn(),
    addEducation: vi.fn(),
    addPosition: vi.fn(),
    addProject: vi.fn(),
    cancelDelete: vi.fn(),
    confirmDelete: vi.fn(),
    fetchError: null,
    importProfileData: vi.fn(),
    pendingDelete: null,
    publish: vi.fn(),
    reorder: vi.fn(),
    requestDeleteCertification: vi.fn(),
    requestDeleteEducation: vi.fn(),
    requestDeletePosition: vi.fn(),
    requestDeleteProject: vi.fn(),
    saveProfile: vi.fn(),
    setExperienceTimelineVisibility: vi.fn(),
    unpublish: vi.fn(),
    updateCertification: vi.fn(),
    updateEducation: vi.fn(),
    updatePosition: vi.fn(),
    updateProject: vi.fn(),
  }),
}));

vi.mock("./dashboard-edit-panel", () => ({ DashboardEditPanel: () => null }));

vi.mock("./dashboard-shell", () => ({
  DashboardShell: ({
    activeSection,
    editorPanel,
    onAction,
  }: {
    activeSection: string;
    editorPanel: ReactNode;
    onAction: (section: "projects") => void;
  }) => (
    <>
      <button onClick={() => onAction("projects")} type="button">
        Switch section
      </button>
      <div data-active-section={activeSection} data-testid="dashboard-shell">
        {editorPanel}
      </div>
    </>
  ),
}));

vi.mock("~/components/confirm-modal", () => ({ ConfirmModal: () => null }));
vi.mock("~/lib/auth-client", () => ({ signOut: vi.fn() }));

import { DashboardEditor } from "./dashboard-editor";

const documentPayload = JSON.stringify({
  certificationOrder: [],
  certifications: [],
  educationOrder: [],
  educations: [],
  positionOrder: [],
  positions: [],
  profile: { displayName: "Server document" },
  projectOrder: [],
  projects: [],
});

describe("DashboardEditor", () => {
  beforeEach(() => {
    state.navigate.mockReset().mockResolvedValue(undefined);
  });

  it("renders the stored document", async () => {
    const onLoadSettled = vi.fn();

    render(
      <DashboardEditor
        activeSection="profile"
        documentPayload={documentPayload}
        handle="alex"
        onLoadSettled={onLoadSettled}
        published={false}
        userId="user-1"
      />,
    );

    expect(await screen.findByTestId("dashboard-shell")).toBeInTheDocument();
    expect(onLoadSettled).toHaveBeenCalledOnce();
  });

  it("opens an empty editable document when no stored payload exists", async () => {
    render(
      <DashboardEditor activeSection="projects" handle="alex" published={false} userId="user-1" />,
    );

    expect(await screen.findByTestId("dashboard-shell")).toHaveAttribute(
      "data-active-section",
      "projects",
    );
  });

  it("does not replace a malformed stored document with an empty editable document", () => {
    expect(() =>
      render(
        <DashboardEditor
          activeSection="profile"
          documentPayload='{"appearance":{"backgroundColor":"invalid"}}'
          handle="alex"
          published={false}
          userId="user-1"
        />,
      ),
    ).toThrow("Malformed document payload");
  });
});

import { render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  loadDocumentKey: vi.fn(),
  mutation: vi.fn(),
  navigate: vi.fn(),
  saveDocumentKey: vi.fn(),
}));

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy({}, { get: (_, key) => () => String(key) }),
}));

vi.mock("react-relay", () => ({
  graphql: () => null,
  useMutation: () => [state.mutation],
}));

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => state.navigate,
}));

vi.mock("~/lib/crypto/cv-document", () => ({
  decryptDocument: vi.fn().mockResolvedValue({
    positionOrder: [],
    positions: [],
    profile: null,
    projectOrder: [],
    projects: [],
  }),
  exportDocumentKey: vi.fn().mockResolvedValue("document-key"),
  importDocumentKey: vi.fn().mockResolvedValue({}),
}));

vi.mock("~/lib/crypto/document-key-store", () => ({
  loadDocumentKey: state.loadDocumentKey,
  saveDocumentKey: state.saveDocumentKey,
}));

vi.mock("~/hooks/use-encrypted-cv-mutations", () => ({
  useEncryptedCvMutations: () => ({
    addPosition: vi.fn(),
    addProject: vi.fn(),
    cancelDelete: vi.fn(),
    confirmDelete: vi.fn(),
    fetchError: null,
    pendingDelete: null,
    publish: vi.fn(),
    reorder: vi.fn(),
    requestDeletePosition: vi.fn(),
    requestDeleteProject: vi.fn(),
    saveProfile: vi.fn(),
    updatePosition: vi.fn(),
    updateProject: vi.fn(),
  }),
}));

vi.mock("./dashboard-edit-panel", () => ({
  DashboardEditPanel: () => null,
}));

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

vi.mock("~/components/confirm-modal", () => ({
  ConfirmModal: () => null,
}));

vi.mock("~/lib/auth-client", () => ({ signOut: vi.fn() }));

import { EncryptedDashboardEditor } from "./encrypted-dashboard-editor";

describe("EncryptedDashboardEditor", () => {
  beforeEach(() => {
    state.loadDocumentKey.mockReset().mockResolvedValue(null);
    state.mutation.mockReset();
    state.navigate.mockReset().mockResolvedValue(undefined);
    state.saveDocumentKey.mockReset().mockResolvedValue(undefined);
  });

  it("recovers an opted-in encrypted CV once when the dashboard opens", async () => {
    state.mutation.mockImplementation(({ onCompleted }) => {
      onCompleted({ recoverAccountKey: "document-key" }, null);
    });

    render(
      <EncryptedDashboardEditor
        accountRecoveryAvailable
        accountRecoveryEnabled
        activeSection="profile"
        encryptedDocument={{
          algorithm: "AES-256-GCM",
          ciphertext: "ciphertext",
          nonce: "nonce",
          schemaVersion: 1,
          version: 1,
        }}
        handle="alex"
        published={false}
        userId="user-1"
      />,
    );

    await waitFor(() => expect(state.mutation).toHaveBeenCalledTimes(1));
  });

  it("registers account recovery when a local key unlocks and recovery is missing", async () => {
    state.loadDocumentKey.mockResolvedValue({} as CryptoKey);
    state.mutation.mockImplementation(({ onCompleted }) => {
      onCompleted({ enableAccountRecovery: { id: "cv" } }, null);
    });

    render(
      <EncryptedDashboardEditor
        accountRecoveryAvailable
        accountRecoveryEnabled={false}
        activeSection="profile"
        encryptedDocument={{
          algorithm: "AES-256-GCM",
          ciphertext: "ciphertext",
          nonce: "nonce",
          schemaVersion: 1,
          version: 1,
        }}
        handle="alex"
        published={false}
        userId="user-1"
      />,
    );

    await waitFor(() => expect(state.mutation).toHaveBeenCalledTimes(1));
    expect(state.mutation.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        variables: { documentKey: "document-key" },
      }),
    );
    await waitFor(() => expect(state.saveDocumentKey).toHaveBeenCalledTimes(2));
    expect(state.saveDocumentKey.mock.calls[1]).toEqual(["user-1", {}]);
  });

  it("attempts account recovery when the local key is missing", async () => {
    state.mutation.mockImplementation(({ onCompleted }) => {
      onCompleted({ recoverAccountKey: "document-key" }, null);
    });

    render(
      <EncryptedDashboardEditor
        accountRecoveryAvailable
        accountRecoveryEnabled={false}
        activeSection="profile"
        encryptedDocument={{
          algorithm: "AES-256-GCM",
          ciphertext: "ciphertext",
          nonce: "nonce",
          schemaVersion: 1,
          version: 1,
        }}
        handle="alex"
        published={false}
        userId="user-1"
      />,
    );

    await waitFor(() => expect(state.mutation).toHaveBeenCalledTimes(1));
  });

  it("does not render an empty publication toolbar above the editor", async () => {
    state.loadDocumentKey.mockResolvedValue({} as CryptoKey);

    render(
      <EncryptedDashboardEditor
        accountRecoveryAvailable={false}
        accountRecoveryEnabled={false}
        activeSection="profile"
        encryptedDocument={{
          algorithm: "AES-256-GCM",
          ciphertext: "ciphertext",
          nonce: "nonce",
          schemaVersion: 1,
          version: 1,
        }}
        handle="alex"
        published={false}
        userId="user-1"
      />,
    );

    const shell = await screen.findByTestId("dashboard-shell");
    expect(shell.querySelector('[role="toolbar"]')).toBeNull();
    expect(shell.querySelector("[data-dashboard-fetch-error]")).toBeNull();
  });

  it("does not show an artificial skeleton while changing sections", async () => {
    const user = (await import("@testing-library/user-event")).default.setup();
    state.loadDocumentKey.mockResolvedValue({} as CryptoKey);
    state.navigate.mockReturnValue(new Promise(() => undefined));

    render(
      <EncryptedDashboardEditor
        accountRecoveryAvailable={false}
        accountRecoveryEnabled={false}
        activeSection="profile"
        encryptedDocument={{
          algorithm: "AES-256-GCM",
          ciphertext: "ciphertext",
          nonce: "nonce",
          schemaVersion: 1,
          version: 1,
        }}
        handle="alex"
        published={false}
        userId="user-1"
      />,
    );

    await screen.findByTestId("dashboard-shell");
    expect(screen.getByTestId("dashboard-shell")).toHaveAttribute("data-active-section", "profile");
    expect(screen.getByTestId("dashboard-shell").parentElement).toHaveAttribute(
      "data-dashboard-ready",
    );
    await user.click(screen.getByRole("button", { name: "Switch section" }));

    expect(screen.getByTestId("dashboard-shell")).toHaveAttribute(
      "data-active-section",
      "projects",
    );
    expect(state.navigate).toHaveBeenCalledWith({
      search: { section: "projects" },
      to: "/dashboard",
    });
    expect(screen.queryByRole("status", { name: "dashboard_loading" })).not.toBeInTheDocument();
    expect(screen.getByTestId("dashboard-shell")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Switch section" })).toBeInTheDocument();
  });

  it("keeps the active section on the unlock skeleton before the document opens", () => {
    state.loadDocumentKey.mockReturnValue(new Promise(() => undefined));

    const { container } = render(
      <EncryptedDashboardEditor
        accountRecoveryAvailable={false}
        accountRecoveryEnabled={false}
        activeSection="projects"
        encryptedDocument={{
          algorithm: "AES-256-GCM",
          ciphertext: "ciphertext",
          nonce: "nonce",
          schemaVersion: 1,
          version: 1,
        }}
        handle="alex"
        published={false}
        userId="user-1"
      />,
    );

    expect(container.querySelector('[data-dashboard-skeleton-section="projects"]')).toBeTruthy();
  });
});

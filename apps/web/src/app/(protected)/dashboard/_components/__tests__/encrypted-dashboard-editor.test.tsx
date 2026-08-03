import { render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  loadDocumentKey: vi.fn(),
  mutation: vi.fn(),
}));

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy({}, { get: (_, key) => () => String(key) }),
}));

vi.mock("react-relay", () => ({
  graphql: () => null,
  useMutation: () => [state.mutation],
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
  saveDocumentKey: vi.fn(),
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

vi.mock("../dashboard-edit-panel", () => ({
  DashboardEditPanel: () => null,
}));

vi.mock("../dashboard-shell", () => ({
  DashboardShell: ({ editorPanel }: { editorPanel: ReactNode }) => (
    <div data-testid="dashboard-shell">{editorPanel}</div>
  ),
}));

vi.mock("~/components/confirm-modal", () => ({
  ConfirmModal: () => null,
}));

vi.mock("~/lib/auth-client", () => ({ signOut: vi.fn() }));

import { EncryptedDashboardEditor } from "../encrypted-dashboard-editor";

describe("EncryptedDashboardEditor", () => {
  beforeEach(() => {
    state.loadDocumentKey.mockReset().mockResolvedValue(null);
    state.mutation.mockReset();
  });

  it("recovers an opted-in encrypted CV once when the dashboard opens", async () => {
    state.mutation.mockImplementation(({ onCompleted }) => {
      onCompleted({ recoverAccountKey: "document-key" }, null);
    });

    render(
      <EncryptedDashboardEditor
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

  it("does not render an empty publication toolbar above the editor", async () => {
    state.loadDocumentKey.mockResolvedValue({} as CryptoKey);

    render(
      <EncryptedDashboardEditor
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
    expect(shell).toBeEmptyDOMElement();
  });
});

import { createEmptyCvDocument } from "@working-cv/cv-document";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CareerWorkflows_viewer$key } from "~/__generated__/CareerWorkflows_viewer.graphql";
import { CareerWorkflows } from "./career-workflows";

const state = vi.hoisted(() => ({
  commit: vi.fn(),
  query: vi.fn(),
  parseBackup: vi.fn(),
  restoreImages: vi.fn(),
  confirmLeave: vi.fn(),
  resetDrafts: vi.fn(),
  data: {
    history: [{ revision: 2, createdAt: "2026-01-02T03:04:00Z", source: "web" }],
    savedVersions: [
      {
        id: "version-1",
        name: "Designer",
        locale: "en",
        updatedAt: "2026-01-02T03:04:00Z",
        pdfOptions: null,
      },
    ],
    connections: [
      {
        id: "connection-1",
        clientName: "Career app",
        createdAt: "2026-01-02T03:04:00Z",
        lastUsedAt: null,
        expiresAt: null,
        scopes: ["working-cv:edit", "working-cv:publish", "working-cv:account-delete"],
      },
    ],
  },
}));
vi.mock("react-relay", () => ({
  useFragment: () => state.data,
  useRelayEnvironment: () => ({}),
  useMutation: (operation: { params: { name: string } }) => [
    (config: unknown) => state.commit(operation.params.name, config),
  ],
  fetchQuery: (
    _environment: unknown,
    operation: { params: { name: string } },
    variables: unknown,
  ) => ({ toPromise: () => state.query(operation.params.name, variables) }),
}));
vi.mock("./editor-draft", () => ({
  useDraftGuard: () => state.confirmLeave,
  useDraftReset: () => state.resetDrafts,
  useUnsavedWork: vi.fn(),
}));
vi.mock("~/lib/account-backup-import", () => ({
  parseAccountBackup: state.parseBackup,
  restoreBackupImages: state.restoreImages,
}));
vi.mock("~/paraglide/messages", () => ({
  m: new Proxy({}, { get: (_, key) => () => String(key) }),
}));
vi.mock("./dashboard-preview", () => ({
  CvPreviewDialog: ({
    document,
    onConfirm,
    onOpenChange,
    error,
  }: {
    document: { profile?: { displayName?: string | null } | null };
    onConfirm: () => Promise<boolean>;
    onOpenChange: (open: boolean) => void;
    error?: string;
  }) => (
    <div role="dialog" aria-label="Preview">
      <p>{document.profile?.displayName}</p>
      {error ? <p>{error}</p> : null}
      <button
        type="button"
        onClick={async () => {
          if (await onConfirm()) onOpenChange(false);
        }}
      >
        Restore reviewed draft
      </button>
    </div>
  ),
}));

const pdfSelection = {
  appearance: { background: "sand" as const, decoration: "frame" as const },
  certificationIds: [],
  educationIds: [],
  includeAvatar: false,
  positionIds: [],
  projectIds: [],
};
const restored = { ...createEmptyCvDocument(), profile: { displayName: "Restored candidate" } };
function setup() {
  const onDocument = vi.fn();
  const onPdfSelection = vi.fn();
  render(
    <CareerWorkflows
      viewerRef={{} as CareerWorkflows_viewer$key}
      revision={6}
      username="ada"
      pdfSelection={pdfSelection}
      onDocument={onDocument}
      onPdfSelection={onPdfSelection}
    />,
  );
  return { user: userEvent.setup(), onDocument, onPdfSelection };
}

describe("CareerWorkflows", () => {
  beforeEach(() => {
    state.commit.mockReset();
    state.query.mockReset();
    state.parseBackup.mockReset();
    state.restoreImages.mockReset();
    state.confirmLeave.mockReset().mockReturnValue(true);
    state.resetDrafts.mockReset();
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("saves a named version with the current revision and PDF settings without loading saved payloads", async () => {
    state.commit.mockImplementation((_name, { onCompleted }) =>
      onCompleted({ saveCvVariant: { id: "cv" } }, null),
    );
    const { user } = setup();
    await user.type(
      screen.getByRole("textbox", { name: "career_version_name" }),
      "Product designer",
    );
    await user.click(screen.getByRole("button", { name: "career_save_version" }));
    expect(state.commit).toHaveBeenCalledWith(
      "CareerWorkflowsSaveVariantMutation",
      expect.objectContaining({
        variables: {
          name: "Product designer",
          locale: "en",
          expectedRevision: 6,
          pdfOptions: JSON.stringify(pdfSelection),
        },
      }),
    );
    expect(state.query).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("career_saved");
  });

  it("keeps a failed version application open and retries the reviewed private document with its PDF settings", async () => {
    state.query.mockResolvedValue({
      cvVariant: { payload: JSON.stringify(restored), pdfOptions: JSON.stringify(pdfSelection) },
    });
    state.commit
      .mockImplementationOnce((_name, { onCompleted }) =>
        onCompleted({}, [{ message: "Changed", extensions: { code: "CONFLICT" } }]),
      )
      .mockImplementationOnce((_name, { onCompleted }) =>
        onCompleted(
          { applyCvVariant: { document: { payload: JSON.stringify(restored), revision: 7 } } },
          null,
        ),
      );
    const { user, onDocument, onPdfSelection } = setup();
    await user.click(screen.getByRole("button", { name: "career_preview_apply" }));
    expect(state.query).toHaveBeenCalledWith("CareerWorkflowsVariantQuery", { id: "version-1" });
    await user.click(await screen.findByRole("button", { name: "Restore reviewed draft" }));
    expect(onDocument).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toHaveTextContent("dashboard_save_conflict");
    await user.click(screen.getByRole("button", { name: "Restore reviewed draft" }));
    expect(state.commit).toHaveBeenLastCalledWith(
      "CareerWorkflowsApplyVariantMutation",
      expect.objectContaining({ variables: { id: "version-1", expectedRevision: 6 } }),
    );
    expect(onDocument).toHaveBeenCalledWith({ payload: JSON.stringify(restored), revision: 7 });
    expect(onPdfSelection).toHaveBeenCalledWith(pdfSelection);
    expect(state.resetDrafts).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("requires draft confirmation before restoring historical content", async () => {
    state.query.mockResolvedValue({
      cvRevision: { payload: JSON.stringify(restored), revision: 2 },
    });
    state.confirmLeave.mockReturnValueOnce(false).mockReturnValue(true);
    state.commit.mockImplementation((_name, { onCompleted }) =>
      onCompleted(
        { restoreCvRevision: { document: { payload: JSON.stringify(restored), revision: 7 } } },
        null,
      ),
    );
    const { user, onDocument } = setup();
    await user.click(screen.getByRole("tab", { name: "career_history" }));
    await user.click(screen.getByRole("button", { name: "career_preview_restore" }));
    await user.click(await screen.findByRole("button", { name: "Restore reviewed draft" }));
    expect(state.commit).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Restore reviewed draft" }));
    expect(state.commit).toHaveBeenCalledWith(
      "CareerWorkflowsRestoreMutation",
      expect.objectContaining({ variables: { revision: 2, expectedRevision: 6 } }),
    );
    expect(onDocument).toHaveBeenCalledOnce();
  });

  it("shows each connection's permissions and revokes only the confirmed connection", async () => {
    state.commit.mockImplementation((_name, { onCompleted }) =>
      onCompleted({ revokeOAuthConnection: { id: "cv" } }, null),
    );
    const { user } = setup();
    await user.click(screen.getByRole("tab", { name: "career_connections" }));
    expect(screen.getByText("career_scope_edit")).toBeInTheDocument();
    expect(screen.getByText("career_scope_publish")).toBeInTheDocument();
    expect(screen.getByText("career_scope_account")).toBeInTheDocument();
    vi.mocked(window.confirm).mockReturnValueOnce(false);
    await user.click(screen.getByRole("button", { name: "career_revoke" }));
    expect(state.commit).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "career_revoke" }));
    expect(state.commit).toHaveBeenCalledWith(
      "CareerWorkflowsRevokeConnectionMutation",
      expect.objectContaining({ variables: { id: "connection-1" } }),
    );
  });

  it("validates a backup locally and uploads only after the replacement is reviewed", async () => {
    state.parseBackup.mockResolvedValue({ document: restored, images: [] });
    state.restoreImages.mockImplementation(async (_backup, restore) => restore());
    state.commit.mockImplementation((_name, { onCompleted }) =>
      onCompleted(
        { restoreBackupDocument: { document: { payload: JSON.stringify(restored), revision: 7 } } },
        null,
      ),
    );
    const { user, onDocument } = setup();
    await user.click(screen.getByRole("tab", { name: "career_backup" }));
    const file = new File(["{}"], "backup.json", { type: "application/json" });
    fireEvent.change(screen.getByLabelText("career_backup_choose"), { target: { files: [file] } });
    await screen.findByRole("dialog");
    expect(state.parseBackup).toHaveBeenCalledWith(file);
    expect(state.restoreImages).not.toHaveBeenCalled();
    expect(state.commit).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Restore reviewed draft" }));
    expect(state.commit).toHaveBeenCalledWith(
      "CareerWorkflowsImportBackupMutation",
      expect.objectContaining({
        variables: {
          input: { payload: JSON.stringify(restored), version: 1, expectedRevision: 6 },
        },
      }),
    );
    expect(onDocument).toHaveBeenCalledOnce();
  });
});

import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";
import { createEmptyCvDocument } from "~/lib/cv-document-store";

const state = vi.hoisted(() => ({ mutations: vi.fn(), applyLanguage: vi.fn() }));
vi.mock("react-relay", () => ({ useMutation: () => [vi.fn()] }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));
vi.mock("~/hooks/use-cv-mutations", () => ({ useCvMutations: state.mutations }));
vi.mock("~/lib/i18n/language-preference", () => ({ applyLanguagePreference: state.applyLanguage }));
vi.mock("../-hooks/use-dashboard-section-transition", () => ({
  useDashboardSectionTransition: () => ({
    displayedSection: "profile",
    handleSectionChange: vi.fn(),
  }),
}));
vi.mock("./editor-draft", () => ({
  EditorDraftProvider: ({ children }: { children: ReactNode }) => children,
  useDraftGuard: () => () => true,
  useDraftReset: () => vi.fn(),
}));
vi.mock("./dashboard-editor-panel", () => ({ DashboardEditorPanel: () => null }));
vi.mock("./career-workflows", () => ({ CareerWorkflows: () => null }));
vi.mock("./dashboard-preview", () => ({ CvPreviewDialog: () => null }));
vi.mock("./dashboard-preview-tools", () => ({ DashboardPreviewTools: () => null }));
vi.mock("./pdf-export-options-modal", () => ({ PdfExportOptionsModal: () => null }));
vi.mock("./dashboard-shell", () => ({
  DashboardShell: ({ editorPanel }: { editorPanel: ReactNode }) => editorPanel,
}));
vi.mock("~/components/confirm-modal", () => ({ ConfirmModal: () => null }));
vi.mock("~/paraglide/messages", () => ({
  m: new Proxy({}, { get: (_, key) => () => String(key) }),
}));

import { DashboardEditor } from "./dashboard-editor";

it("pairs the initial document with its revision when Relay refreshes before the editor mounts", () => {
  state.applyLanguage.mockReturnValueOnce(true).mockReturnValue(false);
  state.mutations.mockReturnValue({ pendingDelete: null, currentRevision: 3 });
  const first = { ...createEmptyCvDocument(), profile: { displayName: "Initial draft" } };
  const refreshed = { ...createEmptyCvDocument(), profile: { displayName: "Another writer" } };
  const view = render(
    <DashboardEditor
      activeSection="profile"
      handle="ada"
      published={false}
      documentPayload={JSON.stringify(first)}
      documentRevision={3}
    />,
  );
  expect(state.mutations).not.toHaveBeenCalled();
  view.rerender(
    <DashboardEditor
      activeSection="profile"
      handle="ada"
      published={false}
      documentPayload={JSON.stringify(refreshed)}
      documentRevision={4}
      preferredLocale="en"
    />,
  );
  expect(state.mutations).toHaveBeenCalledWith(
    expect.objectContaining({ document: first, documentRevision: 3 }),
  );
  expect(state.mutations).not.toHaveBeenCalledWith(
    expect.objectContaining({ documentRevision: 4 }),
  );
});

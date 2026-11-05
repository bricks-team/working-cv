import { fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import {
  DraftTracker,
  EditorDraftProvider,
  clearEditorDrafts,
  useEditorDraft,
} from "./editor-draft";

const router = vi.hoisted(() => ({
  blocker: null as null | { shouldBlockFn: () => boolean; enableBeforeUnload: () => boolean },
}));
vi.mock("@tanstack/react-router", () => ({
  useBlocker: (options: typeof router.blocker) => {
    router.blocker = options;
  },
}));
vi.mock("~/paraglide/messages", () => ({
  m: new Proxy({}, { get: (_, key) => () => String(key) }),
}));

function Form({ baseline = "Saved" }: { baseline?: string }) {
  const draft = useEditorDraft("profile", { name: baseline });
  const [values, setValues] = useState(draft.defaultValues);
  return (
    <>
      <DraftTracker values={values} track={draft.track} />
      <input
        aria-label="Name"
        value={values.name}
        onChange={(event) => setValues({ name: event.target.value })}
      />
      <button onClick={() => draft.saved(values)}>Save</button>
      {draft.pendingRecovery ? (
        <button onClick={() => setValues(draft.recover())}>Restore</button>
      ) : null}
    </>
  );
}

beforeEach(() => {
  sessionStorage.clear();
  vi.restoreAllMocks();
});

it("restores a same-account text draft after a remount and clears it after saving", async () => {
  const view = render(
    <EditorDraftProvider owner="alice">
      <Form />
    </EditorDraftProvider>,
  );
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Unsaved" } });
  await waitFor(() => expect(router.blocker?.enableBeforeUnload()).toBe(true));
  expect(sessionStorage.length).toBe(1);
  view.unmount();
  render(
    <EditorDraftProvider owner="alice">
      <Form />
    </EditorDraftProvider>,
  );
  expect(screen.getByLabelText("Name")).toHaveValue("Unsaved");
  fireEvent.click(screen.getByText("Save"));
  await waitFor(() => expect(sessionStorage.length).toBe(0));
  expect(router.blocker?.enableBeforeUnload()).toBe(false);
});

it("does not replace changed server content until the user explicitly restores", async () => {
  const view = render(
    <EditorDraftProvider owner="alice">
      <Form />
    </EditorDraftProvider>,
  );
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Old draft" } });
  view.unmount();
  render(
    <EditorDraftProvider owner="alice">
      <Form baseline="Updated on another device" />
    </EditorDraftProvider>,
  );
  expect(screen.getByLabelText("Name")).toHaveValue("Updated on another device");
  expect(sessionStorage.length).toBe(1);
  fireEvent.click(screen.getByText("Restore"));
  expect(screen.getByLabelText("Name")).toHaveValue("Old draft");
});

it("isolates drafts by account, rejects expired data, and clears only the signed-out account", () => {
  const key = "working-cv:draft:alice:profile";
  sessionStorage.setItem(
    key,
    JSON.stringify({
      version: 1,
      baseline: JSON.stringify({ name: "Saved" }),
      values: { name: "Private" },
      savedAt: Date.now(),
    }),
  );
  const other = render(
    <EditorDraftProvider owner="bob">
      <Form />
    </EditorDraftProvider>,
  );
  expect(screen.getByLabelText("Name")).toHaveValue("Saved");
  other.unmount();
  clearEditorDrafts("bob");
  expect(sessionStorage.getItem(key)).not.toBeNull();
  const stored = sessionStorage.getItem(key);
  if (!stored) throw new Error("Expected a draft");
  const expired = JSON.parse(stored);
  sessionStorage.setItem(
    key,
    JSON.stringify({ ...expired, savedAt: Date.now() - 25 * 60 * 60 * 1000 }),
  );
  render(
    <EditorDraftProvider owner="alice">
      <Form />
    </EditorDraftProvider>,
  );
  expect(screen.getByLabelText("Name")).toHaveValue("Saved");
  expect(sessionStorage.getItem(key)).toBeNull();
});

it("blocks route and browser exits while dirty and keeps the draft after confirmation", async () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  render(
    <EditorDraftProvider owner="alice">
      <Form />
    </EditorDraftProvider>,
  );
  expect(router.blocker?.shouldBlockFn()).toBe(false);
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Work" } });
  await waitFor(() => expect(router.blocker?.enableBeforeUnload()).toBe(true));
  expect(router.blocker?.shouldBlockFn()).toBe(true);
  confirm.mockReturnValue(true);
  expect(router.blocker?.shouldBlockFn()).toBe(false);
  expect(sessionStorage.length).toBe(1);
});

it("keeps education drafts from before the double-major field available for recovery", () => {
  sessionStorage.setItem(
    "working-cv:draft:alice:education:new",
    JSON.stringify({
      version: 1,
      baseline: JSON.stringify({ institution: "", fieldOfStudy: "" }),
      values: { institution: "Draft University", fieldOfStudy: "Design" },
      savedAt: Date.now(),
    }),
  );
  const { result } = renderHook(
    () =>
      useEditorDraft("education:new", {
        institution: "",
        fieldOfStudy: "",
        doubleMajor: "",
      }),
    {
      wrapper: ({ children }) => (
        <EditorDraftProvider owner="alice">{children}</EditorDraftProvider>
      ),
    },
  );
  expect(result.current.pendingRecovery).toBe(true);
  expect(result.current.recover()).toEqual({
    institution: "Draft University",
    fieldOfStudy: "Design",
    doubleMajor: "",
  });
});

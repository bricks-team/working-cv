import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { ChangesTracker, EditorChangesProvider, useEditorChanges } from "./editor-changes";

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
  const changes = useEditorChanges("profile", { name: baseline });
  const [values, setValues] = useState(changes.defaultValues);
  return (
    <>
      <ChangesTracker values={values} track={changes.track} />
      <input
        aria-label="Name"
        value={values.name}
        onChange={(event) => setValues({ name: event.target.value })}
      />
      <button onClick={() => changes.saved(values)}>Save</button>
    </>
  );
}

beforeEach(() => {
  sessionStorage.clear();
  vi.restoreAllMocks();
});

it("blocks route and browser exits while dirty without storing edits", async () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  const view = render(
    <EditorChangesProvider>
      <Form />
    </EditorChangesProvider>,
  );
  expect(router.blocker?.shouldBlockFn()).toBe(false);
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Work" } });
  await waitFor(() => expect(router.blocker?.enableBeforeUnload()).toBe(true));
  expect(router.blocker?.shouldBlockFn()).toBe(true);
  confirm.mockReturnValue(true);
  expect(router.blocker?.shouldBlockFn()).toBe(false);
  expect(sessionStorage.length).toBe(0);
  view.unmount();
  render(
    <EditorChangesProvider>
      <Form />
    </EditorChangesProvider>,
  );
  expect(screen.getByLabelText("Name")).toHaveValue("Saved");
});

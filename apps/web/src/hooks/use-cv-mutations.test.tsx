import { useState } from "react";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createEmptyCvDocument } from "~/lib/cv-document-store";

const state = vi.hoisted(() => ({
  publish: vi.fn(),
  save: vi.fn(),
  unpublish: vi.fn(),
}));

vi.mock("react-relay", () => ({
  useMutation: (operation: { params: { name: string } }) => {
    if (operation.params.name.includes("Publish")) return [state.publish];
    if (operation.params.name.includes("Unpublish")) return [state.unpublish];
    return [state.save];
  },
}));

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy({}, { get: (_, key) => () => String(key) }),
}));

import { useCvMutations } from "./use-cv-mutations";

describe("useCvMutations", () => {
  beforeEach(() => {
    state.publish.mockReset().mockImplementation(({ onCompleted }) => onCompleted({}, null));
    state.save
      .mockReset()
      .mockImplementation(({ onCompleted, variables }) =>
        onCompleted(
          { saveDocument: { document: { revision: variables.input.expectedRevision + 1 } } },
          null,
        ),
      );
    state.unpublish.mockReset();
  });

  it("keeps restored versions private through further edits until explicit publication", async () => {
    const { result } = renderHook(() => {
      const [document, setDocument] = useState(createEmptyCvDocument());
      return {
        document,
        actions: useCvMutations({ document, setDocument, published: true, documentRevision: 4 }),
      };
    });
    await act(async () =>
      result.current.actions.acceptServerDocument({
        payload: JSON.stringify({
          ...createEmptyCvDocument(),
          profile: { displayName: "Restored" },
        }),
        revision: 5,
      }),
    );
    expect(result.current.document.profile?.displayName).toBe("Restored");
    expect(result.current.actions.currentRevision).toBe(5);
    expect(state.publish).not.toHaveBeenCalled();
    await act(async () => {
      expect(
        await result.current.actions.saveProfile({ displayName: "Edited restoration" }),
      ).toMatchObject({ draftSaved: true, publicationSynced: false });
    });
    expect(state.publish).not.toHaveBeenCalled();
    expect(state.save.mock.calls[0]?.[0].variables.input.expectedRevision).toBe(5);
    await act(async () => {
      expect(await result.current.actions.retryPublication()).toBe(true);
    });
    expect(state.publish.mock.calls[0]?.[0].variables.input.expectedRevision).toBe(6);
    expect(result.current.actions.publicationError).toBeNull();
    await act(async () =>
      result.current.actions.acceptServerDocument({
        payload: JSON.stringify(createEmptyCvDocument()),
        revision: 5,
      }),
    );
    expect(result.current.document.profile?.displayName).toBe("Edited restoration");
  });

  it("keeps a saved draft and retries only publication without duplicating an item", async () => {
    state.publish
      .mockImplementationOnce(({ onCompleted }) => onCompleted({}, [{ message: "Offline" }]))
      .mockImplementationOnce(({ onCompleted }) => onCompleted({}, null));
    const { result } = renderHook(() => {
      const [document, setDocument] = useState(createEmptyCvDocument());
      return {
        document,
        actions: useCvMutations({ document, setDocument, published: true, documentRevision: 4 }),
      };
    });
    await act(async () => {
      expect(
        await result.current.actions.addProject({ title: "Portfolio", showInCv: true }),
      ).toEqual({ draftSaved: true, publicationSynced: false });
    });
    expect(result.current.document.projects).toHaveLength(1);
    expect(state.save.mock.calls[0]?.[0].variables.input.expectedRevision).toBe(4);
    expect(result.current.actions.publicationError).toBe("dashboard_publication_pending");
    await act(async () => {
      expect(await result.current.actions.retryPublication()).toBe(true);
    });
    expect(state.save).toHaveBeenCalledOnce();
    expect(state.publish).toHaveBeenCalledTimes(2);
    expect(state.publish.mock.calls[1]?.[0].variables.input.expectedRevision).toBe(5);
    expect(result.current.document.projects).toHaveLength(1);
    expect(result.current.actions.publicationError).toBeNull();
  });

  it("preserves the local document when another writer wins the revision check", async () => {
    state.save.mockImplementation(({ onCompleted }) =>
      onCompleted({}, [{ message: "Changed", extensions: { code: "CONFLICT" } }]),
    );
    const setDocument = vi.fn();
    const { result } = renderHook(() =>
      useCvMutations({
        document: createEmptyCvDocument(),
        documentRevision: 3,
        published: true,
        setDocument,
      }),
    );
    await act(async () => {
      expect(await result.current.saveProfile({ displayName: "Draft" })).toEqual({
        draftSaved: false,
        publicationSynced: false,
        error: "dashboard_save_conflict",
      });
    });
    expect(setDocument).not.toHaveBeenCalled();
    expect(state.publish).not.toHaveBeenCalled();
    expect(result.current.fetchError).toBe("dashboard_save_conflict");
  });

  it("does not pair an older local document with a background query's newer revision", async () => {
    state.save.mockImplementation(({ variables, onCompleted }) => {
      expect(variables.input.expectedRevision).toBe(3);
      onCompleted({}, [{ message: "Changed", extensions: { code: "CONFLICT" } }]);
    });
    const { result, rerender } = renderHook(
      ({ revision }) => {
        const [document, setDocument] = useState(createEmptyCvDocument());
        return useCvMutations({
          document,
          documentRevision: revision,
          published: false,
          setDocument,
        });
      },
      { initialProps: { revision: 3 } },
    );
    rerender({ revision: 4 });
    await act(async () => {
      expect((await result.current.saveProfile({ displayName: "Local draft" })).draftSaved).toBe(
        false,
      );
    });
    expect(result.current.currentRevision).toBe(3);
    expect(result.current.fetchError).toBe("dashboard_save_conflict");
    expect(state.publish).not.toHaveBeenCalled();
  });

  it("rejects overlapping saves until the first request settles", async () => {
    let complete: ((value: unknown, errors: null) => void) | undefined;
    state.save.mockImplementation(({ onCompleted }) => {
      complete = onCompleted;
    });
    const { result } = renderHook(() => {
      const [document, setDocument] = useState(createEmptyCvDocument());
      return useCvMutations({ document, published: false, setDocument });
    });
    let first: ReturnType<typeof result.current.saveProfile>;
    await act(async () => {
      first = result.current.saveProfile({ displayName: "First" });
      expect((await result.current.saveProfile({ displayName: "Second" })).draftSaved).toBe(false);
    });
    expect(state.save).toHaveBeenCalledOnce();
    await act(async () => {
      complete?.({ saveDocument: { document: { revision: 1 } } }, null);
      expect((await first).draftSaved).toBe(true);
    });
  });

  it("refreshes the public snapshot with the saved document while publication is enabled", async () => {
    const setDocument = vi.fn();
    const { result } = renderHook(() =>
      useCvMutations({
        document: createEmptyCvDocument(),
        published: true,
        setDocument,
      }),
    );

    await act(() =>
      result.current.saveProfile({
        address: "123 Main St, Seoul",
        displayName: "Updated public name",
        phone: "+82 10-1234-5678",
      }),
    );

    expect(state.save).toHaveBeenCalledOnce();
    expect(JSON.parse(state.save.mock.calls[0]?.[0].variables.input.payload)).toMatchObject({
      profile: {
        address: "123 Main St, Seoul",
        displayName: "Updated public name",
        phone: "+82 10-1234-5678",
      },
    });
    expect(setDocument).toHaveBeenCalledWith(
      expect.objectContaining({
        profile: expect.objectContaining({ displayName: "Updated public name" }),
      }),
    );
    expect(state.publish).toHaveBeenCalledOnce();
    expect(state.publish.mock.calls[0]?.[0].variables.input).toEqual({
      expectedRevision: 1,
      publicUrlEnabled: null,
    });
  });

  it("keeps unpublished saves private", async () => {
    const { result } = renderHook(() =>
      useCvMutations({
        document: createEmptyCvDocument(),
        published: false,
        setDocument: vi.fn(),
      }),
    );

    await act(() => result.current.saveProfile({ displayName: "Private name" }));

    expect(state.save).toHaveBeenCalledOnce();
    expect(state.publish).not.toHaveBeenCalled();
  });

  it("persists timeline visibility and refreshes a published snapshot", async () => {
    const setDocument = vi.fn();
    const onSaveProfileSuccess = vi.fn();
    const onSetExperienceTimelineVisibilitySuccess = vi.fn();
    const { result } = renderHook(() =>
      useCvMutations({
        callbacks: { onSaveProfileSuccess, onSetExperienceTimelineVisibilitySuccess },
        document: createEmptyCvDocument(),
        published: true,
        setDocument,
      }),
    );

    await act(() => result.current.setExperienceTimelineVisibility(true));

    expect(setDocument).toHaveBeenCalledWith(
      expect.objectContaining({ profile: { showExperienceTimeline: true } }),
    );
    expect(state.publish.mock.calls[0]?.[0].variables.input.expectedRevision).toBe(1);
    expect(onSetExperienceTimelineVisibilitySuccess).toHaveBeenCalledWith(true);
    expect(onSaveProfileSuccess).not.toHaveBeenCalled();
  });

  it("routes timeline visibility failures to its setting feedback", async () => {
    state.save
      .mockReset()
      .mockImplementation(({ onCompleted }) => onCompleted({}, [{ message: "Temporary failure" }]));
    const onSetExperienceTimelineVisibilityError = vi.fn();
    const { result } = renderHook(() =>
      useCvMutations({
        callbacks: { onSetExperienceTimelineVisibilityError },
        document: createEmptyCvDocument(),
        published: false,
        setDocument: vi.fn(),
      }),
    );

    await act(() => result.current.setExperienceTimelineVisibility(true));

    expect(onSetExperienceTimelineVisibilityError).toHaveBeenCalledOnce();
    expect(result.current.fetchError).toBeNull();
  });

  it("clears a failed save message after a successful retry", async () => {
    state.save
      .mockReset()
      .mockImplementationOnce(({ onCompleted }) =>
        onCompleted({}, [{ message: "Temporary failure" }]),
      )
      .mockImplementationOnce(({ onCompleted }) =>
        onCompleted({ saveDocument: { document: { revision: 1 } } }, null),
      );
    const { result } = renderHook(() =>
      useCvMutations({
        document: createEmptyCvDocument(),
        published: false,
        setDocument: vi.fn(),
      }),
    );

    await act(() => result.current.saveProfile({ displayName: "First attempt" }));
    expect(result.current.fetchError).toBe("dashboard_errors_save_failed");

    await act(() => result.current.saveProfile({ displayName: "Retry" }));
    expect(result.current.fetchError).toBeNull();
  });

  it("keeps publication failures separate from document save errors", async () => {
    state.publish
      .mockReset()
      .mockImplementation(({ onCompleted }) => onCompleted({}, [{ message: "Temporary failure" }]));
    const onPublicationError = vi.fn();
    const { result } = renderHook(() =>
      useCvMutations({
        callbacks: { onPublicationError },
        document: createEmptyCvDocument(),
        published: false,
        setDocument: vi.fn(),
      }),
    );

    await act(() => result.current.publish(true));

    expect(onPublicationError).toHaveBeenCalledWith("dashboard_errors_publish_failed");
    expect(result.current.publicationError).toBe("dashboard_publication_pending");
    expect(result.current.fetchError).toBeNull();
  });
});

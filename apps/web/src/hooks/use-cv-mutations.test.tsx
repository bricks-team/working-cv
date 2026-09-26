import { createEmptyCvDocument } from "@working-cv/cv-document";
import { useState } from "react";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  publish: vi.fn(),
  sync: vi.fn(),
  save: vi.fn(),
  unpublish: vi.fn(),
}));

vi.mock("react-relay", () => ({
  useMutation: (operation: { params: { name: string } }) => {
    if (operation.params.name.includes("Publish")) return [state.publish];
    if (operation.params.name.includes("Unpublish")) return [state.unpublish];
    if (operation.params.name.includes("Sync")) return [state.sync];
    return [state.save];
  },
}));

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy({}, { get: (_, key) => () => String(key) }),
}));

import { useCvMutations } from "./use-cv-mutations";

describe("useCvMutations", () => {
  beforeEach(() => {
    state.sync.mockReset().mockImplementation(({ onCompleted, variables }) =>
      onCompleted(
        {
          syncPublishedCv: {
            shareToken: variables.input.expectedShareToken,
            publicSnapshot: { publicUrlEnabled: true },
          },
        },
        null,
      ),
    );
    state.publish.mockReset().mockImplementation(({ onCompleted, variables }) =>
      onCompleted(
        {
          publishCv: {
            shareToken: "current-token",
            publicSnapshot: { publicUrlEnabled: variables.input.publicUrlEnabled },
          },
        },
        null,
      ),
    );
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
        actions: useCvMutations({
          publicUrlEnabled: true,
          document,
          setDocument,
          published: true,
          shareToken: "current-token",
          documentRevision: 4,
        }),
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
    expect(state.sync).not.toHaveBeenCalled();
    await act(async () => {
      expect(
        await result.current.actions.saveProfile({ displayName: "Edited restoration" }),
      ).toMatchObject({ draftSaved: true, publicationSynced: false });
    });
    expect(state.sync).not.toHaveBeenCalled();
    expect(state.save.mock.calls[0]?.[0].variables.input.expectedRevision).toBe(5);
    await act(async () => {
      expect(await result.current.actions.retryPublication()).toBe(true);
    });
    expect(state.sync.mock.calls[0]?.[0].variables.input.expectedRevision).toBe(6);
    expect(result.current.actions.publicationError).toBeNull();
    await act(async () =>
      result.current.actions.acceptServerDocument({
        payload: JSON.stringify(createEmptyCvDocument()),
        revision: 5,
      }),
    );
    expect(result.current.document.profile?.displayName).toBe("Edited restoration");
  });

  it.each(["success", "conflict", "network"] as const)(
    "keeps a restored document private after a late automatic publication %s",
    async (outcome) => {
      state.sync.mockImplementationOnce(() => undefined);
      const onSaveProfileSuccess = vi.fn();
      const onPublicationError = vi.fn();
      const { result } = renderHook(() => {
        const [document, setDocument] = useState(createEmptyCvDocument());
        return {
          document,
          actions: useCvMutations({
            document,
            setDocument,
            published: true,
            shareToken: "current-token",
            publicUrlEnabled: true,
            documentRevision: 4,
            callbacks: { onSaveProfileSuccess, onPublicationError },
          }),
        };
      });
      let saving: ReturnType<typeof result.current.actions.saveProfile> | undefined;
      await act(async () => {
        saving = result.current.actions.saveProfile({ displayName: "Published edit" });
      });
      expect(state.sync).toHaveBeenCalledOnce();
      const request = state.sync.mock.calls[0]?.[0];
      await act(async () => {
        result.current.actions.acceptServerDocument({
          payload: JSON.stringify({
            ...createEmptyCvDocument(),
            profile: { displayName: "Private restoration" },
          }),
          revision: 6,
        });
      });
      await act(async () => {
        if (outcome === "network") request.onError(new Error("Offline"));
        else
          request.onCompleted(
            {
              syncPublishedCv: {
                shareToken: "old-token",
                publicSnapshot: { publicUrlEnabled: false },
              },
            },
            outcome === "conflict" ? [{ extensions: { code: "CONFLICT" } }] : null,
          );
        expect(await saving).toEqual({ draftSaved: true, publicationSynced: false });
      });
      expect(result.current.document.profile?.displayName).toBe("Private restoration");
      expect(result.current.actions.currentRevision).toBe(6);
      expect(result.current.actions.publicationError).toBe("dashboard_publication_pending");
      expect(result.current.actions.publishing).toBe(false);
      expect(onSaveProfileSuccess).not.toHaveBeenCalled();
      expect(onPublicationError).not.toHaveBeenCalled();
      await act(async () => {
        expect(
          await result.current.actions.saveProfile({ displayName: "Edited restoration" }),
        ).toEqual({ draftSaved: true, publicationSynced: false });
      });
      expect(state.sync).toHaveBeenCalledOnce();
      await act(async () => expect(await result.current.actions.retryPublication()).toBe(true));
      expect(state.sync.mock.calls[1]?.[0].variables.input).toEqual({
        expectedRevision: 7,
        expectedShareToken: "current-token",
      });
    },
  );

  it.each(["success", "conflict", "network"] as const)(
    "discards a late save %s after accepting a restored document",
    async (outcome) => {
      state.save.mockImplementationOnce(() => undefined);
      const onSaveProfileSuccess = vi.fn();
      const { result } = renderHook(() => {
        const [document, setDocument] = useState(createEmptyCvDocument());
        return {
          document,
          actions: useCvMutations({
            document,
            setDocument,
            published: true,
            shareToken: "current-token",
            publicUrlEnabled: true,
            documentRevision: 4,
            callbacks: { onSaveProfileSuccess },
          }),
        };
      });
      let saving: ReturnType<typeof result.current.actions.saveProfile> | undefined;
      await act(async () => {
        saving = result.current.actions.saveProfile({ displayName: "Superseded save" });
      });
      const request = state.save.mock.calls[0]?.[0];
      await act(async () => {
        result.current.actions.acceptServerDocument({
          payload: JSON.stringify({
            ...createEmptyCvDocument(),
            profile: { displayName: "Restored" },
          }),
          revision: 6,
        });
      });
      await act(async () => {
        if (outcome === "network") request.onError(new Error("Offline"));
        else
          request.onCompleted(
            { saveDocument: { document: { revision: 5 } } },
            outcome === "conflict" ? [{ extensions: { code: "CONFLICT" } }] : null,
          );
        expect(await saving).toMatchObject({
          draftSaved: outcome === "success",
          publicationSynced: false,
        });
      });
      expect(result.current.document.profile?.displayName).toBe("Restored");
      expect(result.current.actions.currentRevision).toBe(6);
      expect(result.current.actions.fetchError).toBeNull();
      expect(result.current.actions.publicationError).toBe("dashboard_publication_pending");
      expect(onSaveProfileSuccess).not.toHaveBeenCalled();
      expect(state.sync).not.toHaveBeenCalled();
      await act(async () => {
        await result.current.actions.saveProfile({ displayName: "Edited restoration" });
      });
      expect(state.save.mock.calls[1]?.[0].variables.input.expectedRevision).toBe(6);
      expect(state.sync).not.toHaveBeenCalled();
    },
  );

  it("discards a superseded explicit publication callback and retry intent", async () => {
    state.publish.mockImplementationOnce(() => undefined);
    const onPublishSuccess = vi.fn();
    const { result } = renderHook(() => {
      const [document, setDocument] = useState(createEmptyCvDocument());
      return useCvMutations({
        document,
        setDocument,
        published: true,
        shareToken: "current-token",
        publicUrlEnabled: false,
        documentRevision: 4,
        callbacks: { onPublishSuccess },
      });
    });
    let publishing: Promise<boolean> | undefined;
    await act(async () => {
      publishing = result.current.publish(true);
    });
    await act(async () =>
      result.current.acceptServerDocument({
        payload: JSON.stringify(createEmptyCvDocument()),
        revision: 5,
      }),
    );
    await act(async () => {
      state.publish.mock.calls[0]?.[0].onCompleted(
        {
          publishCv: {
            shareToken: "old-token",
            publicSnapshot: { publicUrlEnabled: true },
          },
        },
        null,
      );
      expect(await publishing).toBe(false);
    });
    expect(onPublishSuccess).not.toHaveBeenCalled();
    expect(result.current.publicationError).toBe("dashboard_publication_pending");
    await act(async () => expect(await result.current.retryPublication()).toBe(true));
    expect(state.publish).toHaveBeenCalledOnce();
    expect(state.sync.mock.calls[0]?.[0].variables.input).toEqual({
      expectedRevision: 5,
      expectedShareToken: "current-token",
    });
    expect(onPublishSuccess).not.toHaveBeenCalled();
  });

  it("cancels first publication when its initial save is superseded by restoration", async () => {
    state.save.mockImplementationOnce(() => undefined);
    const onPublishSuccess = vi.fn();
    const { result } = renderHook(() => {
      const [document, setDocument] = useState(createEmptyCvDocument());
      return useCvMutations({
        document,
        setDocument,
        published: false,
        shareToken: null,
        publicUrlEnabled: true,
        callbacks: { onPublishSuccess },
      });
    });
    let publishing: Promise<boolean> | undefined;
    await act(async () => {
      publishing = result.current.publish(true);
    });
    await act(async () =>
      result.current.acceptServerDocument({
        payload: JSON.stringify(createEmptyCvDocument()),
        revision: 2,
      }),
    );
    await act(async () => {
      state.save.mock.calls[0]?.[0].onCompleted(
        {
          saveDocument: { document: { revision: 1 } },
        },
        null,
      );
      expect(await publishing).toBe(false);
    });
    expect(state.publish).not.toHaveBeenCalled();
    expect(onPublishSuccess).not.toHaveBeenCalled();
    expect(result.current.currentRevision).toBe(2);
  });

  it("keeps a saved draft and retries only publication without duplicating an item", async () => {
    state.sync
      .mockImplementationOnce(({ onCompleted }) => onCompleted({}, [{ message: "Offline" }]))
      .mockImplementationOnce(({ onCompleted }) =>
        onCompleted(
          {
            syncPublishedCv: {
              shareToken: "current-token",
              publicSnapshot: { publicUrlEnabled: true },
            },
          },
          null,
        ),
      );
    const { result } = renderHook(() => {
      const [document, setDocument] = useState(createEmptyCvDocument());
      return {
        document,
        actions: useCvMutations({
          publicUrlEnabled: true,
          document,
          setDocument,
          published: true,
          shareToken: "current-token",
          documentRevision: 4,
        }),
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
    expect(state.sync).toHaveBeenCalledTimes(2);
    expect(state.sync.mock.calls[1]?.[0].variables.input.expectedRevision).toBe(5);
    expect(result.current.document.projects).toHaveLength(1);
    expect(result.current.actions.publicationError).toBeNull();
  });

  it("saves the private draft without recreating a publication revoked in another tab", async () => {
    state.sync.mockImplementation(({ onCompleted }) =>
      onCompleted({}, [{ message: "Publication changed", extensions: { code: "CONFLICT" } }]),
    );
    const { result } = renderHook(() => {
      const [document, setDocument] = useState(createEmptyCvDocument());
      return useCvMutations({
        publicUrlEnabled: true,
        document,
        setDocument,
        published: true,
        shareToken: "revoked-token",
        documentRevision: 4,
      });
    });
    await act(async () => {
      expect(await result.current.saveProfile({ displayName: "Private edit" })).toEqual({
        draftSaved: true,
        publicationSynced: false,
      });
    });
    expect(state.publish).not.toHaveBeenCalled();
    expect(state.sync.mock.calls[0]?.[0].variables.input).toEqual({
      expectedRevision: 5,
      expectedShareToken: "revoked-token",
    });
    expect(result.current.currentRevision).toBe(5);
    expect(result.current.publicationError).toBe("dashboard_save_conflict");
    await act(async () => expect(await result.current.retryPublication()).toBe(false));
    expect(state.save).toHaveBeenCalledOnce();
    expect(state.publish).not.toHaveBeenCalled();
  });

  it("retains the reviewed publication state when retrying an explicit publication", async () => {
    state.publish
      .mockImplementationOnce(({ onError }) => onError(new Error("Offline")))
      .mockImplementationOnce(({ onCompleted }) =>
        onCompleted({}, [{ message: "Token changed", extensions: { code: "CONFLICT" } }]),
      );
    const { result, rerender } = renderHook(
      ({ token }) => {
        const [document, setDocument] = useState(createEmptyCvDocument());
        return useCvMutations({
          document,
          setDocument,
          documentRevision: 4,
          published: true,
          shareToken: token,
          publicUrlEnabled: false,
        });
      },
      { initialProps: { token: "reviewed-token" } },
    );
    const reviewed = { shareToken: "reviewed-token", publicUrlEnabled: false };
    await act(async () => expect(await result.current.publish(true, reviewed)).toBe(false));
    rerender({ token: "rotated-token" });
    await act(async () => expect(await result.current.retryPublication()).toBe(false));
    expect(state.publish.mock.calls[1]?.[0].variables.input).toEqual({
      expectedRevision: 4,
      expectedPublication: reviewed,
      publicUrlEnabled: true,
    });
    expect(state.sync).not.toHaveBeenCalled();
  });

  it("retries the latest reviewed edits while retaining the publication precondition", async () => {
    state.publish.mockImplementationOnce(({ onError }) => onError(new Error("Offline")));
    const onPublishSuccess = vi.fn();
    const { result } = renderHook(() => {
      const [document, setDocument] = useState(createEmptyCvDocument());
      return useCvMutations({
        document,
        setDocument,
        published: true,
        shareToken: "current-token",
        publicUrlEnabled: false,
        documentRevision: 4,
        callbacks: { onPublishSuccess },
      });
    });
    await act(async () =>
      result.current.acceptServerDocument({
        payload: JSON.stringify(createEmptyCvDocument()),
        revision: 5,
      }),
    );
    await act(async () => expect(await result.current.publish(true)).toBe(false));
    await act(async () => {
      await result.current.saveProfile({ displayName: "Reviewed revision" });
    });
    expect(state.sync).not.toHaveBeenCalled();
    await act(async () => expect(await result.current.retryPublication()).toBe(true));
    expect(state.publish.mock.calls[1]?.[0].variables.input).toEqual({
      expectedRevision: 6,
      expectedPublication: { shareToken: "current-token", publicUrlEnabled: false },
      publicUrlEnabled: true,
    });
    expect(onPublishSuccess).toHaveBeenCalledOnce();
  });

  it("preserves the local document when another writer wins the revision check", async () => {
    state.save.mockImplementation(({ onCompleted }) =>
      onCompleted({}, [{ message: "Changed", extensions: { code: "CONFLICT" } }]),
    );
    const setDocument = vi.fn();
    const { result } = renderHook(() =>
      useCvMutations({
        publicUrlEnabled: true,
        document: createEmptyCvDocument(),
        documentRevision: 3,
        published: true,
        shareToken: "current-token",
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
    expect(state.sync).not.toHaveBeenCalled();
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
          shareToken: null,
          publicUrlEnabled: true,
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
    expect(state.sync).not.toHaveBeenCalled();
  });

  it("rejects overlapping saves until the first request settles", async () => {
    let complete: ((value: unknown, errors: null) => void) | undefined;
    state.save.mockImplementation(({ onCompleted }) => {
      complete = onCompleted;
    });
    const { result } = renderHook(() => {
      const [document, setDocument] = useState(createEmptyCvDocument());
      return useCvMutations({
        shareToken: null,
        publicUrlEnabled: true,
        document,
        published: false,
        setDocument,
      });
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
        publicUrlEnabled: true,
        document: createEmptyCvDocument(),
        published: true,
        shareToken: "current-token",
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
    expect(state.sync).toHaveBeenCalledOnce();
    expect(state.sync.mock.calls[0]?.[0].variables.input).toEqual({
      expectedRevision: 1,
      expectedShareToken: "current-token",
    });
  });

  it("keeps unpublished saves private", async () => {
    const { result } = renderHook(() =>
      useCvMutations({
        shareToken: null,
        publicUrlEnabled: true,
        document: createEmptyCvDocument(),
        published: false,
        setDocument: vi.fn(),
      }),
    );

    await act(() => result.current.saveProfile({ displayName: "Private name" }));

    expect(state.save).toHaveBeenCalledOnce();
    expect(state.sync).not.toHaveBeenCalled();
  });

  it("persists timeline visibility and refreshes a published snapshot", async () => {
    const setDocument = vi.fn();
    const onSaveProfileSuccess = vi.fn();
    const onSetExperienceTimelineVisibilitySuccess = vi.fn();
    const { result } = renderHook(() =>
      useCvMutations({
        publicUrlEnabled: true,
        callbacks: { onSaveProfileSuccess, onSetExperienceTimelineVisibilitySuccess },
        document: createEmptyCvDocument(),
        published: true,
        shareToken: "current-token",
        setDocument,
      }),
    );

    await act(() => result.current.setExperienceTimelineVisibility(true));

    expect(setDocument).toHaveBeenCalledWith(
      expect.objectContaining({ profile: { showExperienceTimeline: true } }),
    );
    expect(state.sync.mock.calls[0]?.[0].variables.input.expectedRevision).toBe(1);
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
        shareToken: null,
        publicUrlEnabled: true,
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
        shareToken: null,
        publicUrlEnabled: true,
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

  it.each([
    null,
    { shareToken: null, publicSnapshot: { publicUrlEnabled: true } },
    { shareToken: "token", publicSnapshot: null },
  ])("rejects an incomplete publication result: %j", async (publishCv) => {
    state.publish.mockImplementation(({ onCompleted }) => onCompleted({ publishCv }, null));
    const onPublishSuccess = vi.fn();
    const { result } = renderHook(() =>
      useCvMutations({
        document: createEmptyCvDocument(),
        setDocument: vi.fn(),
        documentRevision: 1,
        published: false,
        shareToken: null,
        publicUrlEnabled: true,
        callbacks: { onPublishSuccess },
      }),
    );
    await act(async () => expect(await result.current.publish(true)).toBe(false));
    expect(onPublishSuccess).not.toHaveBeenCalled();
    expect(result.current.publicationError).toBe("dashboard_publication_pending");
  });

  it("keeps publication failures separate from document save errors", async () => {
    state.publish
      .mockReset()
      .mockImplementation(({ onCompleted }) => onCompleted({}, [{ message: "Temporary failure" }]));
    const onPublicationError = vi.fn();
    const { result } = renderHook(() =>
      useCvMutations({
        shareToken: null,
        publicUrlEnabled: true,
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

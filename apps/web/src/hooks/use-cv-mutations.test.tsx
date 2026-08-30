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
    state.save.mockReset().mockImplementation(({ onCompleted }) => onCompleted({}, null));
    state.unpublish.mockReset();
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
    const publishPayload = state.publish.mock.calls[0]?.[0].variables.input.payload;
    expect(JSON.parse(publishPayload)).toMatchObject({
      profile: {
        address: "123 Main St, Seoul",
        displayName: "Updated public name",
        phone: "+82 10-1234-5678",
      },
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
    expect(JSON.parse(state.publish.mock.calls[0]?.[0].variables.input.payload)).toMatchObject({
      profile: { showExperienceTimeline: true },
    });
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
      .mockImplementationOnce(({ onCompleted }) => onCompleted({}, null));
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

  it("routes publication failures to transient feedback without creating a callout", async () => {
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
    expect(result.current.fetchError).toBeNull();
  });
});

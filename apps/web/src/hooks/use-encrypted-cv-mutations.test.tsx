import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createEmptyCvDocument } from "~/lib/crypto/cv-document-store";

const state = vi.hoisted(() => ({
  encryptDocument: vi.fn(),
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

vi.mock("~/lib/crypto/cv-document", async (importOriginal) => ({
  ...(await importOriginal<typeof import("~/lib/crypto/cv-document")>()),
  encryptDocument: state.encryptDocument,
}));

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy({}, { get: (_, key) => () => String(key) }),
}));

import { useEncryptedCvMutations } from "./use-encrypted-cv-mutations";

describe("useEncryptedCvMutations", () => {
  beforeEach(() => {
    state.encryptDocument.mockReset().mockResolvedValue({
      algorithm: "AES-256-GCM",
      ciphertext: "ciphertext",
      nonce: "nonce",
      ownerId: "user-1",
      schemaVersion: 1,
      version: 1,
    });
    state.publish.mockReset().mockImplementation(({ onCompleted }) => onCompleted({}, null));
    state.save.mockReset().mockImplementation(({ onCompleted }) => onCompleted({}, null));
    state.unpublish.mockReset();
  });

  it("refreshes the public snapshot with the saved document while publication is enabled", async () => {
    const setDocument = vi.fn();
    const { result } = renderHook(() =>
      useEncryptedCvMutations({
        document: createEmptyCvDocument(),
        documentKey: {} as CryptoKey,
        ownerId: "user-1",
        published: true,
        setDocument,
      }),
    );

    await act(() => result.current.saveProfile({ displayName: "Updated public name" }));

    expect(state.save).toHaveBeenCalledOnce();
    expect(setDocument).toHaveBeenCalledWith(
      expect.objectContaining({
        profile: expect.objectContaining({ displayName: "Updated public name" }),
      }),
    );
    expect(state.publish).toHaveBeenCalledOnce();
    const publishPayload = state.publish.mock.calls[0]?.[0].variables.input.payload;
    expect(JSON.parse(publishPayload)).toMatchObject({
      profile: { displayName: "Updated public name" },
    });
  });

  it("keeps unpublished saves private", async () => {
    const { result } = renderHook(() =>
      useEncryptedCvMutations({
        document: createEmptyCvDocument(),
        documentKey: {} as CryptoKey,
        ownerId: "user-1",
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
    const { result } = renderHook(() =>
      useEncryptedCvMutations({
        document: createEmptyCvDocument(),
        documentKey: {} as CryptoKey,
        ownerId: "user-1",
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
  });

  it("clears a failed save message after a successful retry", async () => {
    state.save
      .mockReset()
      .mockImplementationOnce(({ onCompleted }) =>
        onCompleted({}, [{ message: "Temporary failure" }]),
      )
      .mockImplementationOnce(({ onCompleted }) => onCompleted({}, null));
    const { result } = renderHook(() =>
      useEncryptedCvMutations({
        document: createEmptyCvDocument(),
        documentKey: {} as CryptoKey,
        ownerId: "user-1",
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
      useEncryptedCvMutations({
        callbacks: { onPublicationError },
        document: createEmptyCvDocument(),
        documentKey: {} as CryptoKey,
        ownerId: "user-1",
        published: false,
        setDocument: vi.fn(),
      }),
    );

    await act(() => result.current.publish());

    expect(onPublicationError).toHaveBeenCalledWith("dashboard_errors_publish_failed");
    expect(result.current.fetchError).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { toDocumentUnlockState } from "../dashboard-editor-state";

describe("dashboard-editor-state", () => {
  it("maps unlock inputs to a recovery_failed state", () => {
    const onRetry = () => undefined;
    expect(
      toDocumentUnlockState({
        documentKey: null,
        documentState: null,
        envelope: null,
        recoveryFailureReason: "missing",
        retryUnlock: onRetry,
        setDocument: () => undefined,
      }),
    ).toEqual({
      status: "recovery_failed",
      reason: "missing",
      onRetry,
    });
  });

  it("maps unlock inputs to an unlocked state", () => {
    const document = {
      positionOrder: [],
      positions: [],
      profile: null,
      projectOrder: [],
      projects: [],
    };
    const documentKey = {} as CryptoKey;
    const envelope = {
      algorithm: "AES-256-GCM" as const,
      ciphertext: "ciphertext",
      nonce: "nonce",
      ownerId: "user-1",
      schemaVersion: 1,
      version: 1 as const,
    };
    const setDocument = () => undefined;

    expect(
      toDocumentUnlockState({
        documentKey,
        documentState: document,
        envelope,
        recoveryFailureReason: null,
        retryUnlock: () => undefined,
        setDocument,
      }),
    ).toEqual({
      status: "unlocked",
      document,
      documentKey,
      envelope,
      setDocument,
    });
  });
});

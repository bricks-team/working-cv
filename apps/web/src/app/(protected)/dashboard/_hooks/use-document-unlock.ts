import { useCallback, useEffect, useMemo, useRef, useState, type SetStateAction } from "react";
import {
  toDocumentUnlockState,
  type DocumentUnlockState,
} from "../_components/dashboard-editor-state";
import { useMutation } from "react-relay";
import InitializeMutation from "~/__generated__/EncryptedDashboardEditorInitializeMutation.graphql";
import InitializeRecoveryMutation from "~/__generated__/EncryptedDashboardEditorInitializeRecoveryMutation.graphql";
import RecoverMutation from "~/__generated__/EncryptedDashboardEditorRecoverMutation.graphql";
import type { useEncryptedCvMutationsSaveMutation } from "~/__generated__/useEncryptedCvMutationsSaveMutation.graphql";
import type { EncryptedDashboardEditorRecoverMutation } from "~/__generated__/EncryptedDashboardEditorRecoverMutation.graphql";
import type { EncryptedDashboardEditorInitializeRecoveryMutation } from "~/__generated__/EncryptedDashboardEditorInitializeRecoveryMutation.graphql";
import { createEmptyCvDocument } from "~/lib/crypto/cv-document-store";
import {
  createDocumentKey,
  decryptDocument,
  encryptDocument,
  exportDocumentKey,
  importDocumentKey,
  type CvDocument,
  type EncryptedDocumentEnvelope,
} from "~/lib/crypto/cv-document";
import { loadDocumentKey, saveDocumentKey } from "~/lib/crypto/document-key-store";

interface ServerEncryptedDocument {
  readonly algorithm: string;
  readonly ciphertext: string;
  readonly nonce: string;
  readonly schemaVersion: number;
  readonly version: number;
}

function createStoredEnvelope(
  encryptedDocument: ServerEncryptedDocument,
  ownerId: string,
): EncryptedDocumentEnvelope {
  return {
    algorithm: "AES-256-GCM",
    ciphertext: encryptedDocument.ciphertext,
    nonce: encryptedDocument.nonce,
    ownerId,
    schemaVersion: encryptedDocument.schemaVersion,
    version: 1,
  };
}

interface UseDocumentUnlockOptions {
  readonly accountRecoveryAvailable: boolean;
  readonly accountRecoveryEnabled: boolean;
  readonly encryptedDocument: ServerEncryptedDocument | null | undefined;
  readonly userId: string;
}

export function useDocumentUnlock({
  accountRecoveryAvailable,
  accountRecoveryEnabled,
  encryptedDocument,
  userId,
}: UseDocumentUnlockOptions) {
  const [commitInitialize] = useMutation<useEncryptedCvMutationsSaveMutation>(InitializeMutation);
  const [commitRecover] = useMutation<EncryptedDashboardEditorRecoverMutation>(RecoverMutation);
  const [commitEnableRecovery] = useMutation<EncryptedDashboardEditorInitializeRecoveryMutation>(
    InitializeRecoveryMutation,
  );
  const [documentState, setDocumentState] = useState<CvDocument | null>(null);
  const [documentKey, setDocumentKey] = useState<CryptoKey | null>(null);
  const [envelope, setEnvelope] = useState<EncryptedDocumentEnvelope | null>(null);
  const [recoveryFailed, setRecoveryFailed] = useState(false);
  const initializationAttemptedFor = useRef<string | null>(null);
  const unlockAttemptedFor = useRef<string | null>(null);
  const recoveryBackfillAttemptedFor = useRef<string | null>(null);

  const enableAutomaticRecovery = useCallback(
    async (key: CryptoKey) => {
      if (!accountRecoveryAvailable || accountRecoveryEnabled) return;
      const documentKeyValue = await exportDocumentKey(key);
      await new Promise<void>((resolve, reject) => {
        commitEnableRecovery({
          variables: { documentKey: documentKeyValue },
          onCompleted: (_, errors) => {
            if (errors?.length) {
              reject(new Error("Account recovery setup failed"));
              return;
            }
            resolve();
          },
          onError: reject,
        });
      });
    },
    [accountRecoveryAvailable, accountRecoveryEnabled, commitEnableRecovery],
  );

  const createDocument = useCallback(async () => {
    const key = await createDocumentKey();
    const initialDocument = createEmptyCvDocument();
    const encrypted = await encryptDocument(initialDocument, key, userId);
    return {
      document: initialDocument,
      key,
      envelope: encrypted,
    };
  }, [userId]);

  const unlockWithKey = useCallback(
    async (key: CryptoKey) => {
      if (!encryptedDocument) {
        throw new Error("Encrypted document not found");
      }
      const storedEnvelope = createStoredEnvelope(encryptedDocument, userId);
      const document = await decryptDocument(storedEnvelope, key, userId);
      setDocumentState(document);
      setDocumentKey(key);
      setEnvelope(storedEnvelope);
      await saveDocumentKey(userId, key);
      setRecoveryFailed(false);
      return key;
    },
    [encryptedDocument, userId],
  );

  const initializeDocument = useCallback(async () => {
    try {
      const created = await createDocument();
      const { ownerId: _ownerId, ...input } = created.envelope;
      await new Promise<void>((resolve, reject) => {
        commitInitialize({
          variables: { input },
          onCompleted: (_, errors) => {
            if (errors?.length) {
              reject(new Error("Encrypted document initialization failed"));
            } else {
              resolve();
            }
          },
          onError: reject,
        });
      });
      setDocumentState(created.document);
      setDocumentKey(created.key);
      setEnvelope(created.envelope);
      await saveDocumentKey(userId, created.key);
      void enableAutomaticRecovery(created.key).catch(() => undefined);
    } catch {
      setDocumentState(null);
    }
  }, [commitInitialize, createDocument, enableAutomaticRecovery, userId]);

  const recoverDocument = useCallback(async () => {
    if (!encryptedDocument) {
      throw new Error("Encrypted document not found");
    }
    const keyValue = await new Promise<string>((resolve, reject) => {
      commitRecover({
        variables: {},
        onCompleted: (response, errors) => {
          if (errors?.length || !response.recoverAccountKey) {
            reject(new Error("Account recovery failed"));
          } else {
            resolve(response.recoverAccountKey);
          }
        },
        onError: reject,
      });
    });
    const key = await importDocumentKey(keyValue);
    await unlockWithKey(key);
  }, [commitRecover, encryptedDocument, unlockWithKey]);

  useEffect(() => {
    if (encryptedDocument || initializationAttemptedFor.current === userId) return;
    initializationAttemptedFor.current = userId;
    void initializeDocument();
  }, [encryptedDocument, initializeDocument, userId]);

  useEffect(() => {
    if (!encryptedDocument || unlockAttemptedFor.current === userId) return;
    unlockAttemptedFor.current = userId;
    void loadDocumentKey(userId)
      .then(async (key) => {
        if (!key) return false;
        await unlockWithKey(key);
        return true;
      })
      .catch(() => false)
      .then(async (unlocked) => {
        if (unlocked) return;
        try {
          await recoverDocument();
        } catch {
          setRecoveryFailed(true);
        }
      })
      .catch(() => undefined);
  }, [encryptedDocument, recoverDocument, unlockWithKey, userId]);

  useEffect(() => {
    if (
      !documentKey ||
      !accountRecoveryAvailable ||
      accountRecoveryEnabled ||
      recoveryBackfillAttemptedFor.current === userId
    ) {
      return;
    }
    recoveryBackfillAttemptedFor.current = userId;
    void enableAutomaticRecovery(documentKey).catch(() => undefined);
  }, [
    accountRecoveryAvailable,
    accountRecoveryEnabled,
    documentKey,
    enableAutomaticRecovery,
    userId,
  ]);

  const setDocument = useCallback((next: SetStateAction<CvDocument>) => {
    setDocumentState((current) => {
      if (!current) {
        return current;
      }
      return typeof next === "function" ? next(current) : next;
    });
  }, []);

  const state = useMemo(
    () =>
      toDocumentUnlockState({
        documentKey,
        documentState,
        envelope,
        recoveryFailed,
        setDocument,
      }),
    [documentKey, documentState, envelope, recoveryFailed, setDocument],
  );

  return { state };
}

export type { DocumentUnlockState };

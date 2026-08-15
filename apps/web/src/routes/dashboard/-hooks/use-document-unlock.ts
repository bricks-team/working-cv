import { useCallback, useEffect, useMemo, useRef, useState, type SetStateAction } from "react";
import {
  toDocumentUnlockState,
  type AccountRecoveryFailureReason,
} from "../-components/dashboard-editor-state";
import { useMutation } from "react-relay";
import type { RecordSourceSelectorProxy } from "relay-runtime";
import InitializeMutation from "~/__generated__/EncryptedDashboardEditorInitializeMutation.graphql";
import InitializeRecoveryMutation from "~/__generated__/EncryptedDashboardEditorInitializeRecoveryMutation.graphql";
import RecoverMutation from "~/__generated__/EncryptedDashboardEditorRecoverMutation.graphql";
import type { EncryptedDashboardEditorInitializeMutation } from "~/__generated__/EncryptedDashboardEditorInitializeMutation.graphql";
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

interface GraphQLErrorLike {
  readonly extensions?: Record<string, unknown> | null;
  readonly message?: string;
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

function recoveryFailureFromErrors(
  errors: readonly GraphQLErrorLike[] | null | undefined,
): AccountRecoveryFailureReason {
  const code = errors?.[0]?.extensions?.code;
  if (code === "ACCOUNT_RECOVERY_UNAVAILABLE") return "unavailable";
  if (code === "NOT_FOUND") return "missing";
  return "failed";
}

function markAccountRecoveryEnabled(store: RecordSourceSelectorProxy) {
  store
    .getRoot()
    .getLinkedRecord("viewer")
    ?.getLinkedRecord("accountRecovery")
    ?.setValue(true, "enabled");
}

const ENABLE_RECOVERY_ATTEMPTS = 3;

async function retryOperation(operation: () => Promise<void>, attempts: number): Promise<void> {
  try {
    await operation();
  } catch (error) {
    if (attempts <= 1) {
      throw error;
    }
    await retryOperation(operation, attempts - 1);
  }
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
  const [commitInitialize] =
    useMutation<EncryptedDashboardEditorInitializeMutation>(InitializeMutation);
  const [commitRecover] = useMutation<EncryptedDashboardEditorRecoverMutation>(RecoverMutation);
  const [commitEnableRecovery] = useMutation<EncryptedDashboardEditorInitializeRecoveryMutation>(
    InitializeRecoveryMutation,
  );
  const [documentState, setDocumentState] = useState<CvDocument | null>(null);
  const [documentKey, setDocumentKey] = useState<CryptoKey | null>(null);
  const [envelope, setEnvelope] = useState<EncryptedDocumentEnvelope | null>(null);
  const [recoveryFailureReason, setRecoveryFailureReason] =
    useState<AccountRecoveryFailureReason | null>(null);
  const [unlockGeneration, setUnlockGeneration] = useState(0);
  const [recoveryEnabledLocally, setRecoveryEnabledLocally] = useState(accountRecoveryEnabled);
  const initializationAttemptedFor = useRef<string | null>(null);
  const unlockAttemptedFor = useRef<string | null>(null);
  const recoveryBackfillAttemptedFor = useRef<string | null>(null);

  useEffect(() => {
    setRecoveryEnabledLocally(accountRecoveryEnabled);
  }, [accountRecoveryEnabled]);

  const enableAutomaticRecovery = useCallback(
    async (key: CryptoKey) => {
      if (!accountRecoveryAvailable || recoveryEnabledLocally) return;
      const documentKeyValue = await exportDocumentKey(key);
      await retryOperation(
        () =>
          new Promise<void>((resolve, reject) => {
            commitEnableRecovery({
              variables: { documentKey: documentKeyValue },
              updater: (store) => {
                markAccountRecoveryEnabled(store);
              },
              onCompleted: (_, errors) => {
                if (errors?.length) {
                  reject(new Error("Account recovery setup failed"));
                  return;
                }
                resolve();
              },
              onError: reject,
            });
          }),
        ENABLE_RECOVERY_ATTEMPTS,
      );
      const hardenedKey = await importDocumentKey(documentKeyValue);
      await saveDocumentKey(userId, hardenedKey);
      setDocumentKey((current) => (current === key ? hardenedKey : current));
      setRecoveryEnabledLocally(true);
    },
    [accountRecoveryAvailable, commitEnableRecovery, recoveryEnabledLocally, userId],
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
      setRecoveryFailureReason(null);
      return key;
    },
    [encryptedDocument, userId],
  );

  const initializeDocument = useCallback(async () => {
    try {
      const created = await createDocument();
      const { ownerId: _ownerId, ...input } = created.envelope;
      const documentKeyValue = accountRecoveryAvailable
        ? await exportDocumentKey(created.key)
        : undefined;
      const persistedKey = documentKeyValue
        ? await importDocumentKey(documentKeyValue)
        : created.key;
      await saveDocumentKey(userId, persistedKey);
      await new Promise<void>((resolve, reject) => {
        commitInitialize({
          variables: { input, documentKey: documentKeyValue },
          updater: (store) => {
            if (documentKeyValue) {
              markAccountRecoveryEnabled(store);
            }
          },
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
      setDocumentKey(persistedKey);
      setEnvelope(created.envelope);
      if (documentKeyValue) {
        setRecoveryEnabledLocally(true);
      } else {
        await enableAutomaticRecovery(created.key);
      }
    } catch {
      setDocumentState(null);
    }
  }, [accountRecoveryAvailable, commitInitialize, createDocument, enableAutomaticRecovery, userId]);

  const recoverDocument = useCallback(async () => {
    if (!encryptedDocument) {
      throw new Error("Encrypted document not found");
    }
    if (!accountRecoveryAvailable) {
      const error = new Error("Account recovery unavailable");
      (error as Error & { recoveryReason: AccountRecoveryFailureReason }).recoveryReason =
        "unavailable";
      throw error;
    }
    const keyValue = await new Promise<string>((resolve, reject) => {
      commitRecover({
        variables: {},
        onCompleted: (response, errors) => {
          if (errors?.length || !response.recoverAccountKey) {
            const error = new Error("Account recovery failed") as Error & {
              recoveryReason: AccountRecoveryFailureReason;
            };
            error.recoveryReason = recoveryFailureFromErrors(errors);
            reject(error);
          } else {
            resolve(response.recoverAccountKey);
          }
        },
        onError: reject,
      });
    });
    const key = await importDocumentKey(keyValue);
    await unlockWithKey(key);
  }, [accountRecoveryAvailable, commitRecover, encryptedDocument, unlockWithKey]);

  const retryUnlock = useCallback(() => {
    setRecoveryFailureReason(null);
    unlockAttemptedFor.current = null;
    setUnlockGeneration((generation) => generation + 1);
  }, []);

  useEffect(() => {
    if (encryptedDocument || initializationAttemptedFor.current === userId) return;
    initializationAttemptedFor.current = userId;
    void initializeDocument();
  }, [encryptedDocument, initializeDocument, userId]);

  useEffect(() => {
    if (!encryptedDocument || unlockAttemptedFor.current === `${userId}:${unlockGeneration}`) {
      return;
    }
    unlockAttemptedFor.current = `${userId}:${unlockGeneration}`;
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
        } catch (error) {
          const reason =
            error &&
            typeof error === "object" &&
            "recoveryReason" in error &&
            (error.recoveryReason === "unavailable" ||
              error.recoveryReason === "missing" ||
              error.recoveryReason === "failed")
              ? error.recoveryReason
              : accountRecoveryAvailable
                ? "failed"
                : "unavailable";
          setRecoveryFailureReason(reason);
        }
      })
      .catch(() => undefined);
  }, [
    accountRecoveryAvailable,
    encryptedDocument,
    recoverDocument,
    unlockGeneration,
    unlockWithKey,
    userId,
  ]);

  useEffect(() => {
    if (
      !documentKey ||
      !accountRecoveryAvailable ||
      recoveryEnabledLocally ||
      recoveryBackfillAttemptedFor.current === userId
    ) {
      return;
    }
    recoveryBackfillAttemptedFor.current = userId;
    void enableAutomaticRecovery(documentKey).catch(() => {
      recoveryBackfillAttemptedFor.current = null;
    });
  }, [
    accountRecoveryAvailable,
    documentKey,
    enableAutomaticRecovery,
    recoveryEnabledLocally,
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
        recoveryFailureReason,
        retryUnlock,
        setDocument,
      }),
    [documentKey, documentState, envelope, recoveryFailureReason, retryUnlock, setDocument],
  );

  return { state };
}

"use client";

import { arrayMove } from "@dnd-kit/sortable";
import { Button, Callout, SnackbarProvider, useSnackbar } from "@working-cv/design-system";
import { useNavigate } from "@tanstack/react-router";
import { useTranslations } from "~/lib/i18n";
import { useCallback, useEffect, useMemo, useRef, useState, type SetStateAction } from "react";
import { useMutation } from "react-relay";
import ChangeUsernameMutation from "~/__generated__/EncryptedDashboardEditorChangeUsernameMutation.graphql";
import InitializeMutation from "~/__generated__/EncryptedDashboardEditorInitializeMutation.graphql";
import InitializeRecoveryMutation from "~/__generated__/EncryptedDashboardEditorInitializeRecoveryMutation.graphql";
import RecoverMutation from "~/__generated__/EncryptedDashboardEditorRecoverMutation.graphql";
import type { useEncryptedCvMutationsSaveMutation } from "~/__generated__/useEncryptedCvMutationsSaveMutation.graphql";
import type { EncryptedDashboardEditorRecoverMutation } from "~/__generated__/EncryptedDashboardEditorRecoverMutation.graphql";
import type { EncryptedDashboardEditorInitializeRecoveryMutation } from "~/__generated__/EncryptedDashboardEditorInitializeRecoveryMutation.graphql";
import type { EncryptedDashboardEditorChangeUsernameMutation } from "~/__generated__/EncryptedDashboardEditorChangeUsernameMutation.graphql";
import type { CvSection } from "~/components/cv-view";
import { ConfirmModal } from "~/components/confirm-modal";
import { useEncryptedCvMutations } from "~/hooks/use-encrypted-cv-mutations";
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
import { signOut } from "~/lib/auth-client";
import { loadDocumentKey, saveDocumentKey } from "~/lib/crypto/document-key-store";
import type { ProfileData } from "~/lib/types";
import { DashboardEditPanel } from "./dashboard-edit-panel";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { DashboardShell } from "./dashboard-shell";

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

interface EncryptedDashboardEditorProps {
  readonly activeSection: CvSection;
  readonly avatarUrl?: string;
  readonly accountRecoveryEnabled: boolean;
  readonly encryptedDocument: ServerEncryptedDocument | null | undefined;
  readonly handle: string;
  readonly published: boolean;
  readonly userId: string;
}

export function EncryptedDashboardEditor(props: EncryptedDashboardEditorProps) {
  const t = useTranslations("dashboard");

  return (
    <SnackbarProvider closeLabel={t("snackbar.close")}>
      <EncryptedDashboardEditorContent {...props} />
    </SnackbarProvider>
  );
}

function EncryptedDashboardEditorContent({
  activeSection,
  avatarUrl,
  accountRecoveryEnabled,
  encryptedDocument,
  handle,
  published,
  userId,
}: EncryptedDashboardEditorProps) {
  const t = useTranslations("dashboard");
  const [commitInitialize] = useMutation<useEncryptedCvMutationsSaveMutation>(InitializeMutation);
  const [commitRecover] = useMutation<EncryptedDashboardEditorRecoverMutation>(RecoverMutation);
  const [commitEnableRecovery] = useMutation<EncryptedDashboardEditorInitializeRecoveryMutation>(
    InitializeRecoveryMutation,
  );
  const [documentState, setDocumentState] = useState<CvDocument | null>(null);
  const [documentKey, setDocumentKey] = useState<CryptoKey | null>(null);
  const [envelope, setEnvelope] = useState<EncryptedDocumentEnvelope | null>(null);
  const [recoveryFailed, setRecoveryFailed] = useState(false);
  const initializationAttempted = useRef(false);
  const recoveryAttempted = useRef(false);

  const enableAutomaticRecovery = useCallback(
    async (key: CryptoKey) => {
      if (accountRecoveryEnabled) return;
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
    [accountRecoveryEnabled, commitEnableRecovery],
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
    try {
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
      const storedEnvelope = createStoredEnvelope(encryptedDocument, userId);
      const document = await decryptDocument(storedEnvelope, key, userId);
      setDocumentState(document);
      setDocumentKey(key);
      setEnvelope(storedEnvelope);
      await saveDocumentKey(userId, key);
      setRecoveryFailed(false);
    } catch {
      setRecoveryFailed(true);
    }
  }, [commitRecover, encryptedDocument, userId]);

  useEffect(() => {
    if (encryptedDocument || initializationAttempted.current) return;
    initializationAttempted.current = true;
    void initializeDocument();
  }, [encryptedDocument, initializeDocument]);

  useEffect(() => {
    if (!encryptedDocument || recoveryAttempted.current) return;
    recoveryAttempted.current = true;
    void loadDocumentKey(userId)
      .then(async (key) => {
        if (!key) return false;
        const storedEnvelope = createStoredEnvelope(encryptedDocument, userId);
        const document = await decryptDocument(storedEnvelope, key, userId);
        setDocumentState(document);
        setDocumentKey(key);
        setEnvelope(storedEnvelope);
        return true;
      })
      .catch(() => false)
      .then((unlocked) => {
        if (!unlocked && accountRecoveryEnabled) {
          void recoverDocument();
          return;
        }
        if (!unlocked) setRecoveryFailed(true);
      })
      .catch(() => undefined);
  }, [accountRecoveryEnabled, encryptedDocument, recoverDocument, userId]);

  const handleRecoverySignOut = useCallback(async () => {
    await signOut({
      fetchOptions: {
        onSuccess: () => {
          window.location.href = "/";
        },
      },
    });
  }, []);

  if (!documentState || !documentKey || !envelope) {
    if (recoveryFailed) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-background-layer p-4">
          <div className="flex max-w-md flex-col items-center gap-4">
            <Callout tone="critical">{t("encryption.accountRecoveryFailed")}</Callout>
            <Button onClick={() => void handleRecoverySignOut()} type="button">
              {t("signOut")}
            </Button>
          </div>
        </div>
      );
    }
    return <DashboardSkeleton loadingLabel={t("loading")} sectionsLabel={t("sections")} />;
  }

  const setUnlockedDocument = (next: SetStateAction<CvDocument>) => {
    setDocumentState((current) => {
      if (!current) {
        return current;
      }
      return typeof next === "function" ? next(current) : next;
    });
  };

  return (
    <UnlockedDashboardEditor
      activeSection={activeSection}
      avatarUrl={avatarUrl}
      document={documentState}
      documentKey={documentKey}
      handle={handle}
      ownerId={userId}
      published={published}
      setDocument={setUnlockedDocument}
    />
  );
}

interface UnlockedDashboardEditorProps {
  readonly activeSection: CvSection;
  readonly avatarUrl?: string;
  readonly document: CvDocument;
  readonly documentKey: CryptoKey;
  readonly handle: string;
  readonly ownerId: string;
  readonly published: boolean;
  readonly setDocument: React.Dispatch<React.SetStateAction<CvDocument>>;
}

function UnlockedDashboardEditor({
  activeSection,
  avatarUrl,
  document,
  documentKey,
  handle,
  ownerId,
  published,
  setDocument,
}: UnlockedDashboardEditorProps) {
  const t = useTranslations("dashboard");
  const [commitChangeUsername] =
    useMutation<EncryptedDashboardEditorChangeUsernameMutation>(ChangeUsernameMutation);
  const [isPublished, setIsPublished] = useState(published);
  const [currentHandle, setCurrentHandle] = useState(handle);
  const navigate = useNavigate();
  const { create } = useSnackbar();
  const positions = useMemo(
    () => orderItems(document.positions, document.positionOrder),
    [document],
  );
  const projects = useMemo(() => orderItems(document.projects, document.projectOrder), [document]);
  const profile = document.profile as ProfileData | null;
  const actions = useEncryptedCvMutations({
    callbacks: useMemo(
      () => ({
        onAddPositionSuccess: () => create({ message: t("snackbar.positionAdded") }),
        onAddProjectSuccess: () => create({ message: t("snackbar.projectAdded") }),
        onDeletePositionSuccess: () => create({ message: t("snackbar.positionDeleted") }),
        onDeleteProjectSuccess: () => create({ message: t("snackbar.projectDeleted") }),
        onSaveProfileSuccess: () => create({ message: t("snackbar.profileSaved") }),
        onUpdatePositionSuccess: () => create({ message: t("snackbar.positionUpdated") }),
        onUpdateProjectSuccess: () => create({ message: t("snackbar.projectUpdated") }),
        onPublishSuccess: () => create({ message: t("snackbar.published") }),
        onUnpublishSuccess: () => create({ message: t("snackbar.unpublished") }),
      }),
      [create, t],
    ),
    document,
    documentKey,
    ownerId,
    setDocument,
  });

  const handleReorderPositions = useCallback(
    (fromIndex: number, toIndex: number) => {
      const reordered = arrayMove(positions, fromIndex, toIndex);
      actions.reorder(
        ownerId,
        reordered.map((item) => item.id),
        document.projectOrder,
      );
    },
    [actions, document.projectOrder, ownerId, positions],
  );

  const handleReorderProjects = useCallback(
    (fromIndex: number, toIndex: number) => {
      const reordered = arrayMove(projects, fromIndex, toIndex);
      actions.reorder(
        ownerId,
        document.positionOrder,
        reordered.map((item) => item.id),
      );
    },
    [actions, document.positionOrder, ownerId, projects],
  );

  const handleSignOut = useCallback(async () => {
    await signOut({
      fetchOptions: {
        onSuccess: () => {
          window.location.href = "/";
        },
      },
    });
  }, []);

  const handleSectionChange = useCallback(
    (section: CvSection) => {
      void navigate({ search: { section }, to: "/dashboard" });
    },
    [navigate],
  );

  const handlePublicationChange = useCallback(
    async (nextPublished: boolean) => {
      const succeeded = nextPublished ? await actions.publish() : await actions.unpublish();
      if (succeeded) {
        setIsPublished(nextPublished);
      }
    },
    [actions],
  );

  const handleUsernameChange = useCallback(
    async (username: string) => {
      try {
        const changed = await new Promise<string>((resolve, reject) => {
          commitChangeUsername({
            variables: { input: { username } },
            onCompleted: (response, errors) => {
              const changedUsername = response.changeUsername?.username;
              if (errors?.length || !changedUsername) {
                reject(new Error("Username change failed"));
                return;
              }
              resolve(changedUsername);
            },
            onError: reject,
          });
        });
        setCurrentHandle(changed);
        void navigate({ replace: true, to: "/dashboard" });
        return true;
      } catch {
        create({ message: t("usernameChangeFailed") });
        return false;
      }
    },
    [commitChangeUsername, create, navigate, t],
  );

  return (
    <>
      <DashboardShell
        actions={[
          {
            description: t("actions.profileDescription"),
            label: t("actions.profile"),
            section: "profile",
          },
          {
            description: t("actions.experienceDescription"),
            label: t("actions.experience"),
            section: "positions",
          },
          {
            description: t("actions.projectsDescription"),
            label: t("actions.projects"),
            section: "projects",
          },
        ]}
        activeSection={activeSection}
        avatarUrl={avatarUrl}
        closeNavigationLabel={t("navigation.close")}
        collapseNavigationLabel={t("navigation.collapse")}
        editorLabel={t("editor")}
        editorPanel={
          <>
            {actions.fetchError ? (
              <Callout className="rounded-none border-x-0 border-t-0" tone="critical">
                {actions.fetchError}
              </Callout>
            ) : null}
            <div className="flex justify-end gap-2 border-border border-b p-3">
              {isPublished ? (
                <Button onClick={() => void actions.publish()} size="small" type="button">
                  {t("encryption.updatePublicCv")}
                </Button>
              ) : null}
            </div>
            <DashboardEditPanel
              actions={{
                addPosition: actions.addPosition,
                addProject: actions.addProject,
                deletePosition: actions.requestDeletePosition,
                deleteProject: actions.requestDeleteProject,
                reorderPositions: handleReorderPositions,
                reorderProjects: handleReorderProjects,
                saveProfile: actions.saveProfile,
                updatePosition: actions.updatePosition,
                updateProject: actions.updateProject,
              }}
              activeSection={activeSection}
              onPublicationChange={handlePublicationChange}
              onUsernameChange={handleUsernameChange}
              positions={positions}
              profile={profile}
              published={isPublished}
              projects={projects}
              username={currentHandle}
            />
          </>
        }
        expandNavigationLabel={t("navigation.expand")}
        handle={currentHandle}
        onAction={handleSectionChange}
        onSignOut={handleSignOut}
        openNavigationLabel={t("navigation.open")}
        profileHref={isPublished ? `/${currentHandle}` : undefined}
        profileLabel={t("viewProfile")}
        profileSettingsLabel={t("profileSettings")}
        sectionsLabel={t("sections")}
        signOutLabel={t("signOut")}
        title={t("title")}
      />
      <ConfirmModal
        cancelLabel={t("confirm.cancel")}
        confirmLabel={t("confirm.delete")}
        message={
          actions.pendingDelete?.type === "position"
            ? t("confirm.deletePosition")
            : t("confirm.deleteProject")
        }
        onCancel={actions.cancelDelete}
        onConfirm={actions.confirmDelete}
        open={actions.pendingDelete !== null}
        title={t("confirm.title")}
      />
    </>
  );
}

function orderItems<T extends { id: string }>(items: T[], order: string[]): T[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  const ordered = order.flatMap((id) => {
    const item = byId.get(id);
    if (!item) {
      return [];
    }
    byId.delete(id);
    return [item];
  });
  return [...ordered, ...byId.values()];
}

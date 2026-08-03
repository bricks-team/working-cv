"use client";

import { arrayMove } from "@dnd-kit/sortable";
import { Button, Callout, SnackbarProvider, useSnackbar } from "@working-cv/design-system";
import { useNavigate } from "@tanstack/react-router";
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
import type { DashboardSection } from "./dashboard-sections";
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
import { m } from "~/paraglide/messages";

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
  readonly activeSection: DashboardSection;
  readonly avatarUrl?: string;
  readonly accountRecoveryAvailable: boolean;
  readonly accountRecoveryEnabled: boolean;
  readonly encryptedDocument: ServerEncryptedDocument | null | undefined;
  readonly handle: string;
  readonly published: boolean;
  readonly userId: string;
}

export function EncryptedDashboardEditor(props: EncryptedDashboardEditorProps) {
  return (
    <SnackbarProvider closeLabel={m.dashboard_snackbar_close()}>
      <EncryptedDashboardEditorContent {...props} />
    </SnackbarProvider>
  );
}

function EncryptedDashboardEditorContent({
  activeSection,
  avatarUrl,
  accountRecoveryAvailable,
  accountRecoveryEnabled,
  encryptedDocument,
  handle,
  published,
  userId,
}: EncryptedDashboardEditorProps) {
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
  const unlockAttempted = useRef(false);
  const recoveryBackfillAttempted = useRef(false);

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
      setRecoveryFailed(true);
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
    if (encryptedDocument || initializationAttempted.current) return;
    initializationAttempted.current = true;
    void initializeDocument();
  }, [encryptedDocument, initializeDocument]);

  useEffect(() => {
    if (!encryptedDocument || unlockAttempted.current) return;
    unlockAttempted.current = true;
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
      recoveryBackfillAttempted.current
    ) {
      return;
    }
    recoveryBackfillAttempted.current = true;
    void enableAutomaticRecovery(documentKey).catch(() => undefined);
  }, [accountRecoveryAvailable, accountRecoveryEnabled, documentKey, enableAutomaticRecovery]);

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
            <Callout tone="critical">{m.dashboard_encryption_account_recovery_failed()}</Callout>
            <Button onClick={() => void handleRecoverySignOut()} type="button">
              {m.dashboard_sign_out()}
            </Button>
          </div>
        </div>
      );
    }
    return (
      <DashboardSkeleton
        loadingLabel={m.dashboard_loading()}
        sectionsLabel={m.dashboard_sections()}
      />
    );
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
  readonly activeSection: DashboardSection;
  readonly avatarUrl?: string;
  readonly document: CvDocument;
  readonly documentKey: CryptoKey;
  readonly handle: string;
  readonly ownerId: string;
  readonly published: boolean;
  readonly setDocument: React.Dispatch<React.SetStateAction<CvDocument>>;
}

const SECTION_LOADING_DURATION_MS = 180;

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
  const [commitChangeUsername] =
    useMutation<EncryptedDashboardEditorChangeUsernameMutation>(ChangeUsernameMutation);
  const [isPublished, setIsPublished] = useState(published);
  const [currentHandle, setCurrentHandle] = useState(handle);
  const [loadingSection, setLoadingSection] = useState<DashboardSection | null>(null);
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
        onAddPositionSuccess: () => create({ message: m.dashboard_snackbar_position_added() }),
        onAddProjectSuccess: () => create({ message: m.dashboard_snackbar_project_added() }),
        onDeletePositionSuccess: () => create({ message: m.dashboard_snackbar_position_deleted() }),
        onDeleteProjectSuccess: () => create({ message: m.dashboard_snackbar_project_deleted() }),
        onSaveProfileSuccess: () => create({ message: m.dashboard_snackbar_profile_saved() }),
        onUpdatePositionSuccess: () => create({ message: m.dashboard_snackbar_position_updated() }),
        onUpdateProjectSuccess: () => create({ message: m.dashboard_snackbar_project_updated() }),
        onPublishSuccess: () => create({ message: m.dashboard_snackbar_published() }),
        onUnpublishSuccess: () => create({ message: m.dashboard_snackbar_unpublished() }),
      }),
      [create],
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
    (section: DashboardSection) => {
      if (section === activeSection) return;
      setLoadingSection(section);
      void navigate({ search: { section }, to: "/dashboard" }).catch(() => {
        setLoadingSection(null);
      });
    },
    [activeSection, navigate],
  );

  useEffect(() => {
    if (loadingSection !== activeSection) return;
    const timeout = window.setTimeout(() => setLoadingSection(null), SECTION_LOADING_DURATION_MS);
    return () => window.clearTimeout(timeout);
  }, [activeSection, loadingSection]);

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
        void navigate({ replace: true, search: { section: "settings" }, to: "/dashboard" });
        return true;
      } catch {
        create({ message: m.dashboard_username_change_failed() });
        return false;
      }
    },
    [commitChangeUsername, create, navigate],
  );

  if (loadingSection) {
    return (
      <DashboardSkeleton
        activeSection={loadingSection}
        loadingLabel={m.dashboard_loading()}
        published={isPublished}
        sectionsLabel={m.dashboard_sections()}
      />
    );
  }

  return (
    <>
      <DashboardShell
        actions={[
          {
            description: m.dashboard_actions_profile_description(),
            label: m.dashboard_actions_profile(),
            section: "profile",
          },
          {
            description: m.dashboard_actions_experience_description(),
            label: m.dashboard_actions_experience(),
            section: "positions",
          },
          {
            description: m.dashboard_actions_projects_description(),
            label: m.dashboard_actions_projects(),
            section: "projects",
          },
        ]}
        activeSection={activeSection}
        avatarUrl={avatarUrl}
        closeNavigationLabel={m.dashboard_navigation_close()}
        collapseNavigationLabel={m.dashboard_navigation_collapse()}
        editorLabel={m.dashboard_editor()}
        editorPanel={
          <>
            {actions.fetchError ? (
              <Callout className="rounded-none border-x-0 border-t-0" tone="critical">
                {actions.fetchError}
              </Callout>
            ) : null}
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
        expandNavigationLabel={m.dashboard_navigation_expand()}
        handle={currentHandle}
        onAction={handleSectionChange}
        onSignOut={handleSignOut}
        openNavigationLabel={m.dashboard_navigation_open()}
        profileHref={isPublished ? `/${currentHandle}` : undefined}
        profileLabel={m.dashboard_view_profile()}
        profileSettingsLabel={m.dashboard_profile_settings()}
        sectionsLabel={m.dashboard_sections()}
        signOutLabel={m.dashboard_sign_out()}
        title={m.dashboard_title()}
      />
      <ConfirmModal
        cancelLabel={m.dashboard_confirm_cancel()}
        confirmLabel={m.dashboard_confirm_delete()}
        message={
          actions.pendingDelete?.type === "position"
            ? m.dashboard_confirm_delete_position()
            : m.dashboard_confirm_delete_project()
        }
        onCancel={actions.cancelDelete}
        onConfirm={actions.confirmDelete}
        open={actions.pendingDelete !== null}
        title={m.dashboard_confirm_title()}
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

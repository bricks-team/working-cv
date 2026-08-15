import { arrayMove } from "@dnd-kit/sortable";
import {
  Box,
  Button,
  Callout,
  Flex,
  SnackbarProvider,
  useSnackbar,
  VStack,
} from "@working-cv/design-system";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation } from "react-relay";
import { match } from "ts-pattern";
import ChangeUsernameMutation from "~/__generated__/EncryptedDashboardEditorChangeUsernameMutation.graphql";
import type { EncryptedDashboardEditorChangeUsernameMutation } from "~/__generated__/EncryptedDashboardEditorChangeUsernameMutation.graphql";
import SetCvDiscoverabilityMutation from "~/__generated__/EncryptedDashboardEditorSetCvDiscoverabilityMutation.graphql";
import type { EncryptedDashboardEditorSetCvDiscoverabilityMutation } from "~/__generated__/EncryptedDashboardEditorSetCvDiscoverabilityMutation.graphql";
import type { DashboardSection } from "./dashboard-sections";
import { ConfirmModal } from "~/components/confirm-modal";
import { useEncryptedCvMutations } from "~/hooks/use-encrypted-cv-mutations";
import { type CvDocument } from "~/lib/crypto/cv-document";
import { orderItems } from "~/lib/order-items";
import { consumeProfilePublicationNudge } from "~/lib/profile-publication-nudge";
import { signOut } from "~/lib/auth-client";
import { removeAvatar, uploadAvatar } from "~/lib/browser-api/client";
import type { CvPdfData } from "~/lib/export-cv-pdf";
import type { ProfileData } from "~/lib/types";
import { useDashboardSectionTransition } from "../-hooks/use-dashboard-section-transition";
import { useDocumentUnlock } from "../-hooks/use-document-unlock";
import { DashboardEditorPanel } from "./dashboard-editor-panel";
import { getDashboardShellActions, getDashboardShellLabels } from "./dashboard-shell-config";
import { DashboardSkeleton } from "./dashboard-skeleton";
import styles from "./encrypted-dashboard-editor.module.css";
import { DashboardShell } from "./dashboard-shell";
import { ProfilePublicationNudgeModal } from "./profile-publication-nudge-modal";
import { m } from "~/paraglide/messages";

const loadCvPdfExporter = () => import("~/lib/export-cv-pdf");

interface ServerEncryptedDocument {
  readonly algorithm: string;
  readonly ciphertext: string;
  readonly nonce: string;
  readonly schemaVersion: number;
  readonly version: number;
}

interface EncryptedDashboardEditorProps {
  readonly activeSection: DashboardSection;
  readonly avatarUrl?: string;
  readonly accountRecoveryAvailable: boolean;
  readonly accountRecoveryEnabled: boolean;
  readonly encryptedDocument: ServerEncryptedDocument | null | undefined;
  readonly discoverable?: boolean;
  readonly handle: string;
  readonly onLoadSettled?: () => void;
  readonly published: boolean;
  readonly publicSnapshotPayload?: string;
  readonly showLoadingFallback?: boolean;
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
  discoverable = false,
  handle,
  onLoadSettled,
  published,
  publicSnapshotPayload,
  showLoadingFallback = true,
  userId,
}: EncryptedDashboardEditorProps) {
  const { restoreFromPublicSnapshot, state } = useDocumentUnlock({
    accountRecoveryAvailable,
    accountRecoveryEnabled,
    encryptedDocument,
    publicSnapshotPayload,
    userId,
  });

  const handleRecoverySignOut = useCallback(async () => {
    await signOut({
      fetchOptions: {
        onSuccess: () => {
          window.location.href = "/";
        },
      },
    });
  }, []);

  useEffect(() => {
    if (state.status !== "loading") onLoadSettled?.();
  }, [onLoadSettled, state.status]);

  return match(state)
    .with({ status: "recovery_failed" }, (failed) => (
      <DashboardRecoveryFailedView
        onRetry={failed.onRetry}
        onRestore={failed.reason === "missing" ? restoreFromPublicSnapshot : null}
        onSignOut={handleRecoverySignOut}
        reason={failed.reason}
      />
    ))
    .with({ status: "loading" }, () =>
      showLoadingFallback ? (
        <DashboardSkeleton
          activeSection={activeSection}
          loadingLabel={m.dashboard_loading()}
          sectionsLabel={m.dashboard_sections()}
        />
      ) : null,
    )
    .with({ status: "unlocked" }, (unlocked) => (
      <UnlockedDashboardEditor
        activeSection={activeSection}
        avatarUrl={avatarUrl}
        document={unlocked.document}
        documentKey={unlocked.documentKey}
        discoverable={discoverable}
        handle={handle}
        ownerId={userId}
        published={published}
        setDocument={unlocked.setDocument}
      />
    ))
    .exhaustive();
}

function DashboardRecoveryFailedView({
  onRetry,
  onRestore,
  onSignOut,
  reason,
}: {
  readonly onRetry: () => void;
  readonly onRestore: (() => void | Promise<void>) | null;
  readonly onSignOut: () => void | Promise<void>;
  readonly reason: "unavailable" | "missing" | "failed";
}) {
  const [restoreConfirmationOpen, setRestoreConfirmationOpen] = useState(false);
  const message = match(reason)
    .with("unavailable", () => m.dashboard_encryption_account_recovery_unavailable())
    .with("missing", () => m.dashboard_encryption_account_recovery_missing())
    .with("failed", () => m.dashboard_encryption_account_recovery_failed())
    .exhaustive();

  return (
    <Flex align="center" className="min-h-dvh bg-background-layer p-4" justify="center">
      <VStack align="center" className="max-w-md" gap="x4">
        <Callout tone="critical">{message}</Callout>
        <Flex align="center" gap="x2" justify="center" wrap="wrap">
          <Button onClick={onRetry} type="button" variant="outline">
            {m.dashboard_encryption_account_recovery_retry()}
          </Button>
          {onRestore ? (
            <Button onClick={() => setRestoreConfirmationOpen(true)} type="button">
              {m.dashboard_encryption_public_restore_button()}
            </Button>
          ) : null}
          <Button onClick={() => void onSignOut()} type="button">
            {m.dashboard_sign_out()}
          </Button>
        </Flex>
        {onRestore ? (
          <ConfirmModal
            cancelLabel={m.dashboard_encryption_public_restore_cancel()}
            confirmLabel={m.dashboard_encryption_public_restore_confirm()}
            message={m.dashboard_encryption_public_restore_message()}
            onCancel={() => setRestoreConfirmationOpen(false)}
            onConfirm={() => {
              setRestoreConfirmationOpen(false);
              void onRestore();
            }}
            open={restoreConfirmationOpen}
            title={m.dashboard_encryption_public_restore_title()}
          />
        ) : null}
      </VStack>
    </Flex>
  );
}

interface UnlockedDashboardEditorProps {
  readonly activeSection: DashboardSection;
  readonly avatarUrl?: string;
  readonly document: CvDocument;
  readonly documentKey: CryptoKey;
  readonly discoverable: boolean;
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
  discoverable,
  handle,
  ownerId,
  published,
  setDocument,
}: UnlockedDashboardEditorProps) {
  const [commitChangeUsername] =
    useMutation<EncryptedDashboardEditorChangeUsernameMutation>(ChangeUsernameMutation);
  const [commitSetDiscoverability] =
    useMutation<EncryptedDashboardEditorSetCvDiscoverabilityMutation>(SetCvDiscoverabilityMutation);
  const [isDiscoverable, setIsDiscoverable] = useState(discoverable);
  const [isPublished, setIsPublished] = useState(published);
  const [currentHandle, setCurrentHandle] = useState(handle);
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState(avatarUrl);
  const [publicationNudgeOpen, setPublicationNudgeOpen] = useState(false);
  const { displayedSection, handleSectionChange } = useDashboardSectionTransition(activeSection);
  const navigate = useNavigate();
  const { create } = useSnackbar();
  const shellLabels = getDashboardShellLabels();
  const positions = useMemo(
    () => orderItems(document.positions, document.positionOrder),
    [document],
  );
  const projects = useMemo(() => orderItems(document.projects, document.projectOrder), [document]);
  const educations = useMemo(
    () => orderItems(document.educations ?? [], document.educationOrder ?? []),
    [document],
  );
  const certifications = useMemo(
    () => orderItems(document.certifications ?? [], document.certificationOrder ?? []),
    [document],
  );
  const profile = document.profile as ProfileData | null;
  const cvPdfData = useMemo<CvPdfData>(
    () => ({
      avatarUrl: currentAvatarUrl,
      certifications: certifications.filter((item) => item.showInCv),
      educations: educations.filter((item) => item.showInCv),
      positions: positions.filter((item) => item.showInCv),
      profile,
      projects: projects.filter((item) => item.showInCv),
      username: currentHandle,
    }),
    [certifications, currentAvatarUrl, currentHandle, educations, positions, profile, projects],
  );
  const actions = useEncryptedCvMutations({
    callbacks: useMemo(
      () => ({
        onAddCertificationSuccess: () =>
          create({ message: m.dashboard_snackbar_certification_added() }),
        onAddEducationSuccess: () => create({ message: m.dashboard_snackbar_education_added() }),
        onAddPositionSuccess: () => create({ message: m.dashboard_snackbar_position_added() }),
        onAddProjectSuccess: () => create({ message: m.dashboard_snackbar_project_added() }),
        onDeleteCertificationSuccess: () =>
          create({ message: m.dashboard_snackbar_certification_deleted() }),
        onDeleteEducationSuccess: () =>
          create({ message: m.dashboard_snackbar_education_deleted() }),
        onDeletePositionSuccess: () => create({ message: m.dashboard_snackbar_position_deleted() }),
        onDeleteProjectSuccess: () => create({ message: m.dashboard_snackbar_project_deleted() }),
        onImportProfileDataSuccess: () =>
          create({ message: m.dashboard_snackbar_profile_data_imported() }),
        onSaveProfileSuccess: () => {
          const showPublicationNudge = !isPublished && consumeProfilePublicationNudge(ownerId);
          if (showPublicationNudge) {
            setPublicationNudgeOpen(true);
            return;
          }
          create({ message: m.dashboard_snackbar_profile_saved() });
        },
        onUpdateCertificationSuccess: () =>
          create({ message: m.dashboard_snackbar_certification_updated() }),
        onUpdateEducationSuccess: () =>
          create({ message: m.dashboard_snackbar_education_updated() }),
        onUpdatePositionSuccess: () => create({ message: m.dashboard_snackbar_position_updated() }),
        onUpdateProjectSuccess: () => create({ message: m.dashboard_snackbar_project_updated() }),
        onPublishSuccess: () => create({ message: m.dashboard_snackbar_published() }),
        onPublicationError: (message) => create({ message, variant: "danger" }),
        onUnpublishSuccess: () => create({ message: m.dashboard_snackbar_unpublished() }),
      }),
      [create, isPublished, ownerId],
    ),
    document,
    documentKey,
    ownerId,
    published: isPublished,
    setDocument,
  });

  const handleReorderPositions = useCallback(
    (fromIndex: number, toIndex: number) => {
      const reordered = arrayMove(positions, fromIndex, toIndex);
      actions.reorder(
        "positions",
        reordered.map((item) => item.id),
      );
    },
    [actions, positions],
  );

  const handleReorderProjects = useCallback(
    (fromIndex: number, toIndex: number) => {
      const reordered = arrayMove(projects, fromIndex, toIndex);
      actions.reorder(
        "projects",
        reordered.map((item) => item.id),
      );
    },
    [actions, projects],
  );

  const handleReorderEducations = useCallback(
    (fromIndex: number, toIndex: number) => {
      actions.reorder(
        "educations",
        arrayMove(educations, fromIndex, toIndex).map((item) => item.id),
      );
    },
    [actions, educations],
  );

  const handleReorderCertifications = useCallback(
    (fromIndex: number, toIndex: number) => {
      actions.reorder(
        "certifications",
        arrayMove(certifications, fromIndex, toIndex).map((item) => item.id),
      );
    },
    [actions, certifications],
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

  const handleAvatarChange = useCallback(
    async (file: File) => {
      try {
        const nextAvatarUrl = await uploadAvatar(file);
        setCurrentAvatarUrl(nextAvatarUrl);
        create({ message: m.dashboard_snackbar_avatar_updated() });
        return true;
      } catch {
        return false;
      }
    },
    [create],
  );

  const handleAvatarRemove = useCallback(async () => {
    try {
      await removeAvatar();
      setCurrentAvatarUrl(undefined);
      create({ message: m.dashboard_snackbar_avatar_removed() });
      return true;
    } catch {
      return false;
    }
  }, [create]);

  const handlePublicationChange = useCallback(
    async (nextPublished: boolean) => {
      const succeeded = nextPublished ? await actions.publish() : await actions.unpublish();
      if (succeeded) {
        setIsPublished(nextPublished);
        if (!nextPublished) setIsDiscoverable(false);
      }
      return succeeded;
    },
    [actions],
  );

  const handleDiscoverabilityChange = useCallback(
    (nextDiscoverable: boolean) =>
      new Promise<boolean>((resolve) => {
        commitSetDiscoverability({
          variables: { discoverable: nextDiscoverable },
          onCompleted: (_, errors) => {
            if (errors?.length) {
              resolve(false);
              return;
            }
            setIsDiscoverable(nextDiscoverable);
            resolve(true);
          },
          onError: () => resolve(false),
        });
      }),
    [commitSetDiscoverability],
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

  const handleExportPdf = useCallback(async () => {
    try {
      const { exportCvPdf } = await loadCvPdfExporter();
      const result = await exportCvPdf(cvPdfData);
      if (result === "cancelled") return;
      create({
        message:
          result === "shared"
            ? m.dashboard_snackbar_pdf_ready()
            : m.dashboard_snackbar_pdf_exported(),
      });
    } catch {
      create({ message: m.dashboard_snackbar_pdf_export_failed() });
    }
  }, [create, cvPdfData]);
  const handleExportPdfIntent = useCallback(() => {
    void loadCvPdfExporter()
      .then(({ prepareCvPdfExport }) => prepareCvPdfExport(cvPdfData))
      .catch(() => undefined);
  }, [cvPdfData]);

  const confirmDeleteMessage = match(actions.pendingDelete)
    .with({ type: "certification" }, () => m.dashboard_confirm_delete_certification())
    .with({ type: "education" }, () => m.dashboard_confirm_delete_education())
    .with({ type: "position" }, () => m.dashboard_confirm_delete_position())
    .with({ type: "project" }, () => m.dashboard_confirm_delete_project())
    .with(null, () => "")
    .exhaustive();

  return (
    <Box className={styles.ready} data-dashboard-ready="">
      <DashboardShell
        actions={getDashboardShellActions()}
        activeSection={displayedSection}
        avatarUrl={currentAvatarUrl}
        editorPanel={
          <DashboardEditorPanel
            actions={{
              addCertification: actions.addCertification,
              addEducation: actions.addEducation,
              addPosition: actions.addPosition,
              addProject: actions.addProject,
              importProfileData: actions.importProfileData,
              deleteCertification: actions.requestDeleteCertification,
              deleteEducation: actions.requestDeleteEducation,
              deletePosition: actions.requestDeletePosition,
              deleteProject: actions.requestDeleteProject,
              reorderCertifications: handleReorderCertifications,
              reorderEducations: handleReorderEducations,
              reorderPositions: handleReorderPositions,
              reorderProjects: handleReorderProjects,
              saveProfile: actions.saveProfile,
              setExperienceTimelineVisibility: actions.setExperienceTimelineVisibility,
              updateCertification: actions.updateCertification,
              updateEducation: actions.updateEducation,
              updatePosition: actions.updatePosition,
              updateProject: actions.updateProject,
            }}
            activeSection={displayedSection}
            avatarFallback={currentHandle}
            avatarUrl={currentAvatarUrl}
            certifications={certifications}
            educations={educations}
            fetchError={actions.fetchError}
            onPublicationChange={handlePublicationChange}
            onAvatarChange={handleAvatarChange}
            onAvatarRemove={handleAvatarRemove}
            onExportPdf={handleExportPdf}
            onExportPdfIntent={handleExportPdfIntent}
            onDiscoverabilityChange={handleDiscoverabilityChange}
            onUsernameChange={handleUsernameChange}
            positions={positions}
            profile={profile}
            discoverable={isDiscoverable}
            published={isPublished}
            projects={projects}
            username={currentHandle}
          />
        }
        handle={currentHandle}
        onAction={handleSectionChange}
        onSignOut={handleSignOut}
        profileHref={isPublished ? `/${currentHandle}` : undefined}
        {...shellLabels}
      />
      <ConfirmModal
        cancelLabel={m.dashboard_confirm_cancel()}
        confirmLabel={m.dashboard_confirm_delete()}
        message={confirmDeleteMessage}
        onCancel={actions.cancelDelete}
        onConfirm={actions.confirmDelete}
        open={actions.pendingDelete !== null}
        title={m.dashboard_confirm_title()}
      />
      <ProfilePublicationNudgeModal
        onGoToSettings={() => {
          setPublicationNudgeOpen(false);
          handleSectionChange("settings");
        }}
        onOpenChange={setPublicationNudgeOpen}
        open={publicationNudgeOpen}
      />
    </Box>
  );
}

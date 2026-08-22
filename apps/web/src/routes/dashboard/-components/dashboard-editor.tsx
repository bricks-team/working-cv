import { arrayMove } from "@dnd-kit/sortable";
import { Box, SnackbarProvider, useSnackbar } from "@working-cv/design-system";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation } from "react-relay";
import { match } from "ts-pattern";
import ChangeUsernameMutation from "~/__generated__/DashboardEditorChangeUsernameMutation.graphql";
import type { DashboardEditorChangeUsernameMutation } from "~/__generated__/DashboardEditorChangeUsernameMutation.graphql";
import SetCvDiscoverabilityMutation from "~/__generated__/DashboardEditorSetCvDiscoverabilityMutation.graphql";
import type { DashboardEditorSetCvDiscoverabilityMutation } from "~/__generated__/DashboardEditorSetCvDiscoverabilityMutation.graphql";
import SetCvPublicUrlMutation from "~/__generated__/DashboardEditorSetCvPublicUrlMutation.graphql";
import type { DashboardEditorSetCvPublicUrlMutation } from "~/__generated__/DashboardEditorSetCvPublicUrlMutation.graphql";
import RotateCvShareTokenMutation from "~/__generated__/DashboardEditorRotateCvShareTokenMutation.graphql";
import type { DashboardEditorRotateCvShareTokenMutation } from "~/__generated__/DashboardEditorRotateCvShareTokenMutation.graphql";
import SetPreferredLocaleMutation from "~/__generated__/DashboardEditorSetPreferredLocaleMutation.graphql";
import type { DashboardEditorSetPreferredLocaleMutation } from "~/__generated__/DashboardEditorSetPreferredLocaleMutation.graphql";
import type { DashboardSection } from "./dashboard-sections";
import { ConfirmModal } from "~/components/confirm-modal";
import { useCvMutations } from "~/hooks/use-cv-mutations";
import { parseCvDocument, type CvDocument } from "~/lib/cv-document";
import { createEmptyCvDocument } from "~/lib/cv-document-store";
import { orderItems } from "~/lib/order-items";
import { consumeProfilePublicationNudge } from "~/lib/profile-publication-nudge";
import { signOut } from "~/lib/auth-client";
import {
  deleteAccount,
  exportAccountData,
  removeAvatar,
  uploadAvatar,
} from "~/lib/browser-api/client";
import { downloadBlob } from "~/lib/download-blob";
import type { CvPdfData } from "~/lib/export-cv-pdf";
import type { ProfileData } from "~/lib/types";
import { useDashboardSectionTransition } from "../-hooks/use-dashboard-section-transition";
import { DashboardEditorPanel } from "./dashboard-editor-panel";
import { getDashboardShellActions, getDashboardShellLabels } from "./dashboard-shell-config";
import styles from "./dashboard-editor.module.css";
import { DashboardShell } from "./dashboard-shell";
import { ProfilePublicationNudgeModal } from "./profile-publication-nudge-modal";
import { m } from "~/paraglide/messages";
import { applyLanguagePreference, type LanguagePreference } from "~/lib/i18n/language-preference";

const loadCvPdfExporter = () => import("~/lib/export-cv-pdf");

function accountExportFilename(username: string) {
  const date = new Date().toISOString().slice(0, 10);
  return `working-cv-account-export-${username}-${date}.json`;
}

interface DashboardEditorProps {
  readonly activeSection: DashboardSection;
  readonly avatarUrl?: string;
  readonly documentPayload?: string | null;
  readonly discoverable?: boolean;
  readonly publicUrlEnabled?: boolean;
  readonly shareToken?: string | null;
  readonly handle: string;
  readonly onLoadSettled?: () => void;
  readonly published: boolean;
  readonly preferredLocale?: LanguagePreference;
  readonly userId: string;
}

function loadDocument(payload: string | null | undefined): CvDocument {
  if (!payload) return createEmptyCvDocument();
  try {
    return parseCvDocument(JSON.parse(payload));
  } catch {
    return createEmptyCvDocument();
  }
}

export function DashboardEditor({
  documentPayload,
  discoverable = false,
  publicUrlEnabled = true,
  shareToken = null,
  onLoadSettled,
  preferredLocale = "auto",
  ...props
}: DashboardEditorProps) {
  const [document, setDocument] = useState(() => loadDocument(documentPayload));
  const [languageReady, setLanguageReady] = useState(false);
  useEffect(() => {
    if (applyLanguagePreference(preferredLocale)) return;
    setLanguageReady(true);
    onLoadSettled?.();
  }, [onLoadSettled, preferredLocale]);

  if (!languageReady) return null;

  return (
    <SnackbarProvider closeLabel={m.dashboard_snackbar_close()}>
      <DashboardEditorContent
        {...props}
        discoverable={discoverable}
        publicUrlEnabled={publicUrlEnabled}
        shareToken={shareToken}
        document={document}
        preferredLocale={preferredLocale}
        setDocument={setDocument}
      />
    </SnackbarProvider>
  );
}

interface DashboardEditorContentProps {
  readonly activeSection: DashboardSection;
  readonly avatarUrl?: string;
  readonly document: CvDocument;
  readonly discoverable: boolean;
  readonly publicUrlEnabled: boolean;
  readonly shareToken: string | null;
  readonly handle: string;
  readonly userId: string;
  readonly published: boolean;
  readonly preferredLocale: LanguagePreference;
  readonly setDocument: React.Dispatch<React.SetStateAction<CvDocument>>;
}

function DashboardEditorContent({
  activeSection,
  avatarUrl,
  document,
  discoverable,
  publicUrlEnabled,
  shareToken,
  handle,
  userId,
  published,
  preferredLocale,
  setDocument,
}: DashboardEditorContentProps) {
  const [commitChangeUsername] =
    useMutation<DashboardEditorChangeUsernameMutation>(ChangeUsernameMutation);
  const [commitSetDiscoverability] = useMutation<DashboardEditorSetCvDiscoverabilityMutation>(
    SetCvDiscoverabilityMutation,
  );
  const [commitSetPreferredLocale] = useMutation<DashboardEditorSetPreferredLocaleMutation>(
    SetPreferredLocaleMutation,
  );
  const [commitSetPublicUrl] =
    useMutation<DashboardEditorSetCvPublicUrlMutation>(SetCvPublicUrlMutation);
  const [commitRotateShareToken] = useMutation<DashboardEditorRotateCvShareTokenMutation>(
    RotateCvShareTokenMutation,
  );
  const [isDiscoverable, setIsDiscoverable] = useState(discoverable);
  const [isPublicUrlEnabled, setIsPublicUrlEnabled] = useState(publicUrlEnabled);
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
  const skillGroups = useMemo(
    () => orderItems(document.skillGroups ?? [], document.skillGroupOrder ?? []),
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
      skillGroups: skillGroups.filter((item) => item.showInCv && item.skills.length > 0),
      username: currentHandle,
    }),
    [
      certifications,
      currentAvatarUrl,
      currentHandle,
      educations,
      positions,
      profile,
      projects,
      skillGroups,
    ],
  );
  const actions = useCvMutations({
    callbacks: useMemo(
      () => ({
        onAddCertificationSuccess: () =>
          create({ message: m.dashboard_snackbar_certification_added() }),
        onAddEducationSuccess: () => create({ message: m.dashboard_snackbar_education_added() }),
        onAddPositionSuccess: () => create({ message: m.dashboard_snackbar_position_added() }),
        onAddProjectSuccess: () => create({ message: m.dashboard_snackbar_project_added() }),
        onDeleteCertificationSuccess: () =>
          create({ message: m.dashboard_snackbar_certification_deleted() }),
        onAddSkillGroupSuccess: () => create({ message: m.dashboard_snackbar_skill_group_added() }),
        onDeleteSkillGroupSuccess: () =>
          create({ message: m.dashboard_snackbar_skill_group_deleted() }),
        onUpdateSkillGroupSuccess: () =>
          create({ message: m.dashboard_snackbar_skill_group_updated() }),
        onDeleteEducationSuccess: () =>
          create({ message: m.dashboard_snackbar_education_deleted() }),
        onDeletePositionSuccess: () => create({ message: m.dashboard_snackbar_position_deleted() }),
        onDeleteProjectSuccess: () => create({ message: m.dashboard_snackbar_project_deleted() }),
        onImportProfileDataSuccess: () =>
          create({ message: m.dashboard_snackbar_profile_data_imported() }),
        onSaveProfileSuccess: () => {
          const showPublicationNudge = !isPublished && consumeProfilePublicationNudge(userId);
          if (showPublicationNudge) {
            setPublicationNudgeOpen(true);
            return;
          }
          create({ message: m.dashboard_snackbar_profile_saved() });
        },
        onSetExperienceTimelineVisibilityError: () =>
          create({
            message: m.dashboard_errors_experience_timeline_update_failed(),
            variant: "danger",
          }),
        onSetExperienceTimelineVisibilitySuccess: (visible: boolean) =>
          create({
            message: visible
              ? m.dashboard_snackbar_experience_timeline_shown()
              : m.dashboard_snackbar_experience_timeline_hidden(),
          }),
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
      [create, isPublished, userId],
    ),
    document,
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

  const handleReorderSkillGroups = useCallback(
    (fromIndex: number, toIndex: number) => {
      actions.reorder(
        "skills",
        arrayMove(skillGroups, fromIndex, toIndex).map((item) => item.id),
      );
    },
    [actions, skillGroups],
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
              create({
                message: m.dashboard_errors_explore_visibility_update_failed(),
                variant: "danger",
              });
              resolve(false);
              return;
            }
            setIsDiscoverable(nextDiscoverable);
            create({
              message: nextDiscoverable
                ? m.dashboard_snackbar_explore_shown()
                : m.dashboard_snackbar_explore_hidden(),
            });
            resolve(true);
          },
          onError: () => {
            create({
              message: m.dashboard_errors_explore_visibility_update_failed(),
              variant: "danger",
            });
            resolve(false);
          },
        });
      }),
    [commitSetDiscoverability, create],
  );

  const handlePublicUrlChange = useCallback(
    (nextEnabled: boolean) =>
      new Promise<boolean>((resolve) => {
        commitSetPublicUrl({
          variables: { enabled: nextEnabled },
          onCompleted: (_, errors) => {
            if (errors?.length) {
              create({
                message: m.dashboard_errors_public_url_update_failed(),
                variant: "danger",
              });
              resolve(false);
              return;
            }
            setIsPublicUrlEnabled(nextEnabled);
            if (!nextEnabled) setIsDiscoverable(false);
            create({
              message: nextEnabled
                ? m.dashboard_snackbar_public_url_enabled()
                : m.dashboard_snackbar_public_url_disabled(),
            });
            resolve(true);
          },
          onError: () => {
            create({ message: m.dashboard_errors_public_url_update_failed(), variant: "danger" });
            resolve(false);
          },
        });
      }),
    [commitSetPublicUrl, create],
  );

  const handleRotateShareToken = useCallback(
    () =>
      new Promise<string | void>((resolve) => {
        commitRotateShareToken({
          variables: {},
          onCompleted: (response, errors) => {
            const nextToken = response.rotateCvShareToken?.shareToken;
            if (errors?.length || !nextToken) {
              create({
                message: m.dashboard_errors_share_link_rotate_failed(),
                variant: "danger",
              });
              resolve();
              return;
            }
            create({ message: m.dashboard_snackbar_share_link_rotated() });
            resolve(nextToken);
          },
          onError: () => {
            create({ message: m.dashboard_errors_share_link_rotate_failed(), variant: "danger" });
            resolve();
          },
        });
      }),
    [commitRotateShareToken, create],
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
        create({ message: m.dashboard_snackbar_username_updated() });
        return true;
      } catch {
        create({ message: m.dashboard_username_change_failed(), variant: "danger" });
        return false;
      }
    },
    [commitChangeUsername, create, navigate],
  );

  const handlePreferredLocaleChange = useCallback(
    (locale: LanguagePreference) =>
      new Promise<boolean>((resolve) => {
        commitSetPreferredLocale({
          variables: { locale },
          onCompleted: (response, errors) => {
            if (errors?.length || response.setPreferredLocale?.locale !== locale) {
              create({ message: m.dashboard_language_change_failed(), variant: "danger" });
              resolve(false);
              return;
            }
            applyLanguagePreference(locale);
            create({ message: m.dashboard_snackbar_language_updated() });
            resolve(true);
          },
          onError: () => {
            create({ message: m.dashboard_language_change_failed(), variant: "danger" });
            resolve(false);
          },
        });
      }),
    [commitSetPreferredLocale, create],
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

  const handleExportData = useCallback(async () => {
    try {
      downloadBlob(await exportAccountData(), accountExportFilename(currentHandle));
      create({ message: m.dashboard_snackbar_data_exported() });
    } catch {
      create({ message: m.dashboard_errors_data_export_failed(), variant: "danger" });
    }
  }, [create, currentHandle]);

  const handleDeleteAccount = useCallback(async () => {
    try {
      await deleteAccount();
      window.location.href = "/";
    } catch {
      create({ message: m.dashboard_errors_account_delete_failed(), variant: "danger" });
    }
  }, [create]);

  const confirmDeleteMessage = match(actions.pendingDelete)
    .with({ type: "certification" }, () => m.dashboard_confirm_delete_certification())
    .with({ type: "skillGroup" }, () => m.dashboard_confirm_delete_skill_group())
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
              addSkillGroup: actions.addSkillGroup,
              deleteCertification: actions.requestDeleteCertification,
              deleteSkillGroup: actions.requestDeleteSkillGroup,
              reorderSkillGroups: handleReorderSkillGroups,
              updateSkillGroup: actions.updateSkillGroup,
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
            skillGroups={skillGroups}
            educations={educations}
            fetchError={actions.fetchError}
            onPublicationChange={handlePublicationChange}
            onPreferredLocaleChange={handlePreferredLocaleChange}
            onAvatarChange={handleAvatarChange}
            onAvatarRemove={handleAvatarRemove}
            onDeleteAccount={handleDeleteAccount}
            onExportData={handleExportData}
            onExportPdf={handleExportPdf}
            onExportPdfIntent={handleExportPdfIntent}
            onDiscoverabilityChange={handleDiscoverabilityChange}
            onPublicUrlChange={handlePublicUrlChange}
            onRotateShareToken={handleRotateShareToken}
            publicUrlEnabled={isPublicUrlEnabled}
            shareToken={shareToken}
            onUsernameChange={handleUsernameChange}
            positions={positions}
            profile={profile}
            discoverable={isDiscoverable}
            published={isPublished}
            preferredLocale={preferredLocale}
            projects={projects}
            username={currentHandle}
          />
        }
        handle={currentHandle}
        onAction={handleSectionChange}
        onSignOut={handleSignOut}
        profileHref={isPublished && isPublicUrlEnabled ? `/${currentHandle}` : undefined}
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

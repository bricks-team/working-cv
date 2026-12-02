import {
  parseCvDocument,
  resolveCvSectionLayout,
  createEmptyCvDocument,
} from "@working-cv/cv-document";
import { arrayMove } from "@dnd-kit/sortable";
import { Box, Button, Callout, SnackbarProvider, useSnackbar } from "@working-cv/design-system";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "react-relay";
import { match } from "ts-pattern";
import ChangeUsernameMutation from "~/__generated__/DashboardEditorChangeUsernameMutation.graphql";
import type { DashboardEditorChangeUsernameMutation } from "~/__generated__/DashboardEditorChangeUsernameMutation.graphql";
import SetCvDiscoverabilityMutation from "~/__generated__/DashboardEditorSetCvDiscoverabilityMutation.graphql";
import type { DashboardEditorSetCvDiscoverabilityMutation } from "~/__generated__/DashboardEditorSetCvDiscoverabilityMutation.graphql";
import RotateCvShareTokenMutation from "~/__generated__/DashboardEditorRotateCvShareTokenMutation.graphql";
import type { DashboardEditorRotateCvShareTokenMutation } from "~/__generated__/DashboardEditorRotateCvShareTokenMutation.graphql";
import SetPreferredLocaleMutation from "~/__generated__/DashboardEditorSetPreferredLocaleMutation.graphql";
import type { DashboardEditorSetPreferredLocaleMutation } from "~/__generated__/DashboardEditorSetPreferredLocaleMutation.graphql";
import { resolveDashboardSection, type DashboardEditorSection } from "./dashboard-sections";
import type { CvVisibility } from "./profile-settings-copy";
import { ConfirmModal } from "~/components/confirm-modal";
import { useCvMutations, type CvPublicationState } from "~/hooks/use-cv-mutations";
import { orderItems } from "~/lib/order-items";
import {
  deleteAccount,
  exportAccountData,
  removeAvatar,
  uploadAvatar,
} from "~/lib/browser-api/client";
import { downloadBlob } from "~/lib/download-blob";
import type { CvPdfData } from "~/lib/export-cv-pdf";
import { applyCvPdfExportSelection, type CvPdfExportSelection } from "~/lib/pdf-export-options";
import { DashboardEditorPanel } from "./dashboard-editor-panel";
import { DashboardPreviewTools } from "./dashboard-preview-tools";
import { PdfExportOptionsModal } from "./pdf-export-options-modal";
import styles from "./dashboard-editor.module.css";
import { useWorkspaceIdentity } from "../-hooks/use-workspace-identity";
import { m } from "~/paraglide/messages";
import { getLocale, baseLocale } from "~/paraglide/runtime";
import { resolveBrowserLocale } from "~/lib/i18n/locale-strategy";
import { applyLanguagePreference, type LanguagePreference } from "~/lib/i18n/language-preference";
import { defaultCvAppearance } from "~/lib/cv-appearance";
import { useResetChanges } from "./editor-changes";
import { DashboardDeferredContent } from "./dashboard-deferred-content";

const loadCvPreview = async () => ({
  default: (await import("./dashboard-preview")).CvPreviewDialog,
});

const loadCvPdfExporter = () => import("~/lib/export-cv-pdf");

function accountExportFilename(username: string) {
  const date = new Date().toISOString().slice(0, 10);
  return `working-cv-account-export-${username}-${date}.json`;
}

interface DashboardEditorProps {
  readonly resumeId?: string;
  readonly activeSection: DashboardEditorSection;
  readonly avatarUrl?: string;
  readonly documentPayload?: string | null;
  readonly documentRevision?: number;
  readonly publishedRevision?: number;
  readonly publishedPayload?: string | null;
  readonly discoverable?: boolean;
  readonly publicUrlEnabled?: boolean;
  readonly shareToken?: string | null;
  readonly handle: string;
  readonly published: boolean;
  readonly preferredLocale?: LanguagePreference;
}

export function DashboardEditor({ preferredLocale = "auto", ...props }: DashboardEditorProps) {
  useEffect(() => {
    applyLanguagePreference(preferredLocale);
  }, [preferredLocale]);
  const editorLocale =
    preferredLocale === "auto"
      ? (resolveBrowserLocale(navigator.languages) ?? baseLocale)
      : preferredLocale;
  if (getLocale() !== editorLocale) return null;

  return (
    <SnackbarProvider closeLabel={m.dashboard_snackbar_close()}>
      <DashboardEditorContent {...props} preferredLocale={preferredLocale} />
    </SnackbarProvider>
  );
}

function DashboardEditorContent({
  resumeId,
  activeSection: requestedSection,
  avatarUrl,
  documentPayload,
  documentRevision = 0,
  publishedRevision = documentRevision,
  publishedPayload,
  discoverable = false,
  publicUrlEnabled = true,
  shareToken = null,
  handle,
  published,
  preferredLocale,
}: DashboardEditorProps & { readonly preferredLocale: LanguagePreference }) {
  const [document, setDocument] = useState(() =>
    documentPayload ? parseCvDocument(JSON.parse(documentPayload)) : createEmptyCvDocument(),
  );
  const activeSection = resolveDashboardSection(requestedSection, document.sectionLayout);
  const resetChanges = useResetChanges();
  const [commitChangeUsername] =
    useMutation<DashboardEditorChangeUsernameMutation>(ChangeUsernameMutation);
  const [commitSetDiscoverability] = useMutation<DashboardEditorSetCvDiscoverabilityMutation>(
    SetCvDiscoverabilityMutation,
  );
  const [commitSetPreferredLocale] = useMutation<DashboardEditorSetPreferredLocaleMutation>(
    SetPreferredLocaleMutation,
  );
  const [commitRotateShareToken] = useMutation<DashboardEditorRotateCvShareTokenMutation>(
    RotateCvShareTokenMutation,
  );
  const [pdfExportOptionsOpen, setPdfExportOptionsOpen] = useState(false);
  const [pdfSelection, setPdfSelection] = useState<CvPdfExportSelection | null>(null);
  const [preview, setPreview] = useState<
    | { intent: "retry" }
    | { intent: "public" | "unlisted"; expectedPublication: CvPublicationState | null }
    | null
  >(null);
  const visibilityResult = useRef<((result: boolean) => void) | null>(null);
  const navigate = useNavigate();
  const { create } = useSnackbar();
  const updateIdentity = useWorkspaceIdentity();
  useEffect(() => () => visibilityResult.current?.(false), []);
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
  const papers = useMemo(
    () => orderItems(document.papers ?? [], document.paperOrder ?? []),
    [document],
  );
  const awards = useMemo(
    () => orderItems(document.awards ?? [], document.awardOrder ?? []),
    [document],
  );
  const profile = document.profile;
  const cvPdfData = useMemo<CvPdfData>(() => {
    const enabled = new Set(
      resolveCvSectionLayout(document.sectionLayout)
        .filter((section) => section.enabled)
        .map(({ id }) => id),
    );
    return {
      avatarUrl,
      certifications: enabled.has("certifications")
        ? certifications.filter((item) => item.showInCv)
        : [],
      papers: enabled.has("papers") ? papers.filter((item) => item.showInCv) : [],
      awards: enabled.has("awards") ? awards.filter((item) => item.showInCv) : [],
      educations: enabled.has("educations") ? educations.filter((item) => item.showInCv) : [],
      positions: enabled.has("positions") ? positions.filter((item) => item.showInCv) : [],
      profile,
      projects: projects.filter((item) => item.showInCv && enabled.has(item.section ?? "projects")),
      sectionLayout: document.sectionLayout,
      username: handle,
    };
  }, [
    papers,
    awards,
    certifications,
    avatarUrl,
    handle,
    document.sectionLayout,
    educations,
    positions,
    profile,
    projects,
  ]);
  const actions = useCvMutations({
    resumeId,
    callbacks: useMemo(
      () => ({
        onAddCertificationSuccess: () =>
          create({ message: m.dashboard_snackbar_certification_added() }),
        onAddPaperSuccess: () => create({ message: m.dashboard_snackbar_paper_added() }),
        onAddAwardSuccess: () => create({ message: m.dashboard_snackbar_award_added() }),
        onAddEducationSuccess: () => create({ message: m.dashboard_snackbar_education_added() }),
        onAddPositionSuccess: () => create({ message: m.dashboard_snackbar_position_added() }),
        onAddProjectSuccess: () => create({ message: m.dashboard_snackbar_project_added() }),
        onDeleteCertificationSuccess: () =>
          create({ message: m.dashboard_snackbar_certification_deleted() }),
        onDeletePaperSuccess: () => create({ message: m.dashboard_snackbar_paper_deleted() }),
        onDeleteAwardSuccess: () => create({ message: m.dashboard_snackbar_award_deleted() }),
        onDeleteEducationSuccess: () =>
          create({ message: m.dashboard_snackbar_education_deleted() }),
        onDeletePositionSuccess: () => create({ message: m.dashboard_snackbar_position_deleted() }),
        onDeleteProjectSuccess: () => create({ message: m.dashboard_snackbar_project_deleted() }),
        onImportProfileDataError: (message) => create({ message, variant: "danger" }),
        onImportProfileDataSuccess: () =>
          create({ message: m.dashboard_snackbar_profile_data_imported() }),
        onSaveProfileSuccess: () => create({ message: m.dashboard_snackbar_profile_saved() }),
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
        onSetAppearanceError: () =>
          create({ message: m.dashboard_errors_appearance_update_failed(), variant: "danger" }),
        onSetAppearanceSuccess: () =>
          create({ message: m.dashboard_snackbar_appearance_updated() }),
        onUpdateCertificationSuccess: () =>
          create({ message: m.dashboard_snackbar_certification_updated() }),
        onUpdatePaperSuccess: () => create({ message: m.dashboard_snackbar_paper_updated() }),
        onUpdateAwardSuccess: () => create({ message: m.dashboard_snackbar_award_updated() }),
        onUpdateEducationSuccess: () =>
          create({ message: m.dashboard_snackbar_education_updated() }),
        onUpdatePositionSuccess: () => create({ message: m.dashboard_snackbar_position_updated() }),
        onUpdateProjectSuccess: () => create({ message: m.dashboard_snackbar_project_updated() }),
        onPublishSuccess: (reachableAtPublicUrl: boolean) => {
          create({
            message: reachableAtPublicUrl
              ? m.dashboard_snackbar_published()
              : m.dashboard_snackbar_unlisted(),
          });
        },
        onPublicationError: (message) => create({ message, variant: "danger" }),
        onUnpublishSuccess: () => create({ message: m.dashboard_snackbar_unpublished() }),
      }),
      [create],
    ),
    document,
    documentRevision,
    publishedRevision,
    published,
    shareToken,
    publicUrlEnabled,
    setDocument,
  });

  const handleReorderPositions = useCallback(
    async (fromIndex: number, toIndex: number) => {
      const reordered = arrayMove(positions, fromIndex, toIndex);
      const result = await actions.reorder(
        "positions",
        reordered.map((item) => item.id),
      );
      return result.draftSaved;
    },
    [actions, positions],
  );

  const handleReorderProjects = useCallback(
    async (section: "projects" | "openSource", fromIndex: number, toIndex: number) => {
      const reordered = arrayMove(
        projects.filter((project) => (project.section ?? "projects") === section),
        fromIndex,
        toIndex,
      ).values();
      const result = await actions.reorder(
        "projects",
        projects.map((item) =>
          (item.section ?? "projects") === section
            ? (reordered.next().value?.id ?? item.id)
            : item.id,
        ),
      );
      return result.draftSaved;
    },
    [actions, projects],
  );

  const handleReorderEducations = useCallback(
    async (fromIndex: number, toIndex: number) => {
      const result = await actions.reorder(
        "educations",
        arrayMove(educations, fromIndex, toIndex).map((item) => item.id),
      );
      return result.draftSaved;
    },
    [actions, educations],
  );

  const handleReorderCertifications = useCallback(
    async (fromIndex: number, toIndex: number) => {
      const result = await actions.reorder(
        "certifications",
        arrayMove(certifications, fromIndex, toIndex).map((item) => item.id),
      );
      return result.draftSaved;
    },
    [actions, certifications],
  );
  const handleReorderPapers = useCallback(
    async (fromIndex: number, toIndex: number) => {
      const result = await actions.reorder(
        "papers",
        arrayMove(papers, fromIndex, toIndex).map((item) => item.id),
      );
      return result.draftSaved;
    },
    [actions, papers],
  );
  const handleReorderAwards = useCallback(
    async (fromIndex: number, toIndex: number) => {
      const result = await actions.reorder(
        "awards",
        arrayMove(awards, fromIndex, toIndex).map((item) => item.id),
      );
      return result.draftSaved;
    },
    [actions, awards],
  );

  const handleAvatarChange = useCallback(
    async (file: File) => {
      try {
        const nextAvatarUrl = await uploadAvatar(file);
        updateIdentity({ avatarUrl: nextAvatarUrl });
        create({ message: m.dashboard_snackbar_avatar_updated() });
        return true;
      } catch {
        return false;
      }
    },
    [create, updateIdentity],
  );

  const handleAvatarRemove = useCallback(async () => {
    try {
      await removeAvatar();
      updateIdentity({ avatarUrl: undefined });
      create({ message: m.dashboard_snackbar_avatar_removed() });
      return true;
    } catch {
      return false;
    }
  }, [create, updateIdentity]);

  const closePreview = (open: boolean) => {
    if (open) return;
    setPreview(null);
    visibilityResult.current?.(false);
    visibilityResult.current = null;
  };

  const handleVisibilityChange = (nextVisibility: CvVisibility) => {
    if (nextVisibility === "private") return actions.unpublish();
    return new Promise<boolean>((resolve) => {
      visibilityResult.current = resolve;
      setPreview({
        intent: nextVisibility,
        expectedPublication: shareToken ? { shareToken, publicUrlEnabled } : null,
      });
    });
  };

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
        updateIdentity({ handle: changed });
        create({ message: m.dashboard_snackbar_username_updated() });
        return true;
      } catch {
        create({ message: m.dashboard_username_change_failed(), variant: "danger" });
        return false;
      }
    },
    [commitChangeUsername, create, updateIdentity],
  );

  const handlePreferredLocaleChange = useCallback(
    (locale: LanguagePreference) =>
      new Promise<boolean>((resolve) => {
        commitSetPreferredLocale({
          variables: { locale },
          onCompleted: (response, errors) => {
            if (errors?.length || response.setPreferredLocale?.preferredLocale !== locale) {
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
    setPdfExportOptionsOpen(true);
  }, []);

  const handleExportPdfSelection = useCallback(
    async (selection: CvPdfExportSelection) => {
      setPdfSelection(selection);
      try {
        const { exportCvPdf } = await loadCvPdfExporter();
        const result = await exportCvPdf(applyCvPdfExportSelection(cvPdfData, selection));
        if (result === "cancelled") return true;
        create({
          message:
            result === "shared"
              ? m.dashboard_snackbar_pdf_ready()
              : m.dashboard_snackbar_pdf_exported(),
        });
        return true;
      } catch {
        create({ message: m.dashboard_snackbar_pdf_export_failed() });
        return false;
      }
    },
    [create, cvPdfData],
  );

  const handleExportPdfIntent = useCallback(() => {
    void loadCvPdfExporter().catch(() => undefined);
  }, []);

  const handleExportData = useCallback(async () => {
    try {
      downloadBlob(await exportAccountData(), accountExportFilename(handle));
      create({ message: m.dashboard_snackbar_data_exported() });
    } catch {
      create({ message: m.dashboard_errors_data_export_failed(), variant: "danger" });
    }
  }, [create, handle]);

  const handleDeleteAccount = useCallback(async () => {
    try {
      await deleteAccount();
      resetChanges();
      window.location.href = "/";
    } catch {
      create({ message: m.dashboard_errors_account_delete_failed(), variant: "danger" });
    }
  }, [create, resetChanges]);

  const confirmDeleteMessage = match(actions.pendingDelete)
    .with({ type: "certification" }, () => m.dashboard_confirm_delete_certification())
    .with({ type: "paper" }, () => m.dashboard_confirm_delete_paper())
    .with({ type: "award" }, () => m.dashboard_confirm_delete_award())
    .with({ type: "education" }, () => m.dashboard_confirm_delete_education())
    .with({ type: "position" }, () => m.dashboard_confirm_delete_position())
    .with({ type: "project" }, () => m.dashboard_confirm_delete_project())
    .with(null, () => "")
    .exhaustive();

  return (
    <Box className={styles.ready} data-dashboard-ready="">
      <>
        {actions.publicationError ? (
          <Callout className="mb-dimension-3" tone="warning">
            <p>{actions.publicationError}</p>
            <Button
              loading={actions.publishing}
              onClick={() => setPreview({ intent: "retry" })}
              type="button"
              variant="outline"
            >
              {m.dashboard_retry_publication()}
            </Button>
          </Callout>
        ) : null}
        <DashboardEditorPanel
          actions={{
            addCertification: actions.addCertification,
            addPaper: actions.addPaper,
            addAward: actions.addAward,
            addEducation: actions.addEducation,
            addPosition: actions.addPosition,
            addProject: actions.addProject,
            importProfileData: actions.importProfileData,
            deleteCertification: actions.requestDeleteCertification,
            deletePaper: actions.requestDeletePaper,
            deleteAward: actions.requestDeleteAward,
            deleteEducation: actions.requestDeleteEducation,
            deletePosition: actions.requestDeletePosition,
            deleteProject: actions.requestDeleteProject,
            reorderCertifications: handleReorderCertifications,
            reorderPapers: handleReorderPapers,
            reorderAwards: handleReorderAwards,
            reorderEducations: handleReorderEducations,
            reorderPositions: handleReorderPositions,
            reorderProjects: handleReorderProjects,
            saveProfile: actions.saveProfile,
            setExperienceTimelineVisibility: actions.setExperienceTimelineVisibility,
            setAppearance: actions.setAppearance,
            setSectionLayout: actions.setSectionLayout,
            updateCertification: actions.updateCertification,
            updatePaper: actions.updatePaper,
            updateAward: actions.updateAward,
            updateEducation: actions.updateEducation,
            updatePosition: actions.updatePosition,
            updateProject: actions.updateProject,
          }}
          activeSection={activeSection}
          sectionLayout={document.sectionLayout}
          avatarFallback={handle}
          avatarUrl={avatarUrl}
          certifications={certifications}
          papers={papers}
          awards={awards}
          educations={educations}
          fetchError={actions.fetchError}
          onPreferredLocaleChange={handlePreferredLocaleChange}
          onAvatarChange={handleAvatarChange}
          onAvatarRemove={handleAvatarRemove}
          onDeleteAccount={handleDeleteAccount}
          onExportData={handleExportData}
          onExportPdf={handleExportPdf}
          onExportPdfIntent={handleExportPdfIntent}
          onDiscoverabilityChange={handleDiscoverabilityChange}
          onRotateShareToken={handleRotateShareToken}
          onVisibilityChange={handleVisibilityChange}
          shareToken={shareToken}
          onUsernameChange={handleUsernameChange}
          positions={positions}
          profile={profile}
          discoverable={discoverable}
          preferredLocale={preferredLocale}
          visibility={published ? (publicUrlEnabled ? "public" : "unlisted") : "private"}
          projects={projects}
          appearance={document.appearance ?? defaultCvAppearance}
          username={handle}
        />
        {activeSection !== "settings" ? (
          <DashboardPreviewTools
            document={document}
            onSectionChange={(section) => {
              if (section !== activeSection)
                void navigate({ to: "/dashboard", search: { section } });
            }}
          />
        ) : null}
      </>

      <ConfirmModal
        cancelLabel={m.dashboard_confirm_cancel()}
        confirmLabel={m.dashboard_confirm_delete()}
        message={confirmDeleteMessage}
        onCancel={actions.cancelDelete}
        onConfirm={actions.confirmDelete}
        open={actions.pendingDelete !== null}
        title={m.dashboard_confirm_title()}
      />
      {preview ? (
        <DashboardDeferredContent
          load={loadCvPreview}
          onCancel={() => closePreview(false)}
          componentProps={{
            document,
            avatarUrl,
            username: handle,
            publishedPayload,
            open: true,
            onOpenChange: closePreview,
            onConfirm: async () => {
              const succeeded =
                preview.intent === "retry"
                  ? await actions.retryPublication()
                  : await actions.publish(preview.intent === "public", preview.expectedPublication);
              if (succeeded) {
                visibilityResult.current?.(true);
                visibilityResult.current = null;
              }
              return succeeded;
            },
            confirmLabel: m.dashboard_review_publish(),
          }}
        />
      ) : null}
      {pdfExportOptionsOpen ? (
        <PdfExportOptionsModal
          data={cvPdfData}
          initialSelection={pdfSelection ?? undefined}
          onConfirm={handleExportPdfSelection}
          onOpenChange={setPdfExportOptionsOpen}
          open
        />
      ) : null}
    </Box>
  );
}

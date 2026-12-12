import { plainDateISO } from "temporal-polyfill/fns/Now";
import { toString as formatDate } from "temporal-polyfill/fns/PlainDate";
import type { CvDocument } from "@working-cv/cv-document";
import {
  Box,
  Button,
  Callout,
  Dialog,
  SnackbarProvider,
  useSnackbar,
} from "@working-cv/design-system";
import { useNavigate, useRouter, useSearch } from "@tanstack/react-router";
import { overlay, OverlayProvider } from "overlay-kit";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { useMutation, useRelayEnvironment } from "react-relay";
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
import { visibilityLabel, type CvVisibility } from "./profile-settings-copy";
import { ConfirmModal } from "~/components/confirm-modal";
import { useCvMutations, type CvDeleteRequest } from "~/hooks/use-cv-mutations";
import { orderItems } from "~/lib/order-items";
import {
  AvatarConflictError,
  deleteAccount,
  exportAccountData,
  updateAvatar,
} from "~/lib/browser-api/client";
import { downloadBlob } from "~/lib/download-blob";
import type { CvPdfData } from "~/lib/export-cv-pdf";
import { applyCvPdfExportSelection, type CvPdfExportSelection } from "~/lib/pdf-export-options";
import { DashboardEditPanel } from "./dashboard-edit-panel";
import { DashboardPreviewTools } from "./dashboard-preview-tools";
import { PdfExportOptionsModal } from "./pdf-export-options-modal";
import styles from "./dashboard-editor.module.css";
import { useWorkspaceIdentity } from "../-hooks/use-workspace-identity";
import { m } from "~/paraglide/messages";
import { getLocale } from "~/paraglide/runtime";
import {
  applyLanguagePreference,
  readAppliedLanguagePreference,
  type LanguagePreference,
} from "~/lib/i18n/language-preference";
import { defaultCvAppearance } from "~/lib/cv-appearance";
import { documentSaveKey, useResetChanges, useTrackWork } from "./editor-changes";
import { DashboardDeferredContent } from "./dashboard-deferred-content";

const loadCvPreview = async () => ({
  default: (await import("./dashboard-preview")).CvPreviewContent,
});

const loadCvPdfExporter = () => import("~/lib/export-cv-pdf");

function accountExportFilename(username: string) {
  const date = formatDate(plainDateISO("UTC"));
  return `working-cv-account-export-${username}-${date}.json`;
}

interface DashboardEditorProps {
  readonly resumeId?: string;
  readonly activeSection: DashboardEditorSection;
  readonly avatarUrl?: string;
  readonly document: CvDocument;
  readonly documentRevision: number;
  readonly documentConflict: boolean;
  readonly setDocument: (document: CvDocument, revision: number) => void;
  readonly publishedRevision?: number;
  readonly publishedPayload?: string | null;
  readonly discoverable?: boolean;
  readonly publicUrlEnabled?: boolean;
  readonly shareToken?: string | null;
  readonly handle: string;
  readonly published: boolean;
  readonly publicationSource: ReactNode;
  readonly preferredLocale?: LanguagePreference;
}

export function DashboardEditor({ preferredLocale = "auto", ...props }: DashboardEditorProps) {
  const environment = useRelayEnvironment();
  const router = useRouter();
  const locale = useSyncExternalStore(
    useCallback(
      (notify: () => void) => {
        applyLanguagePreference(preferredLocale);
        const sync = () => {
          if (document.hidden) return;
          const applied = readAppliedLanguagePreference();
          if (applied && applied !== preferredLocale) {
            environment.commitUpdate((store) => {
              store.getRoot().getLinkedRecord("viewer")?.setValue(applied, "preferredLocale");
            });
          }
          notify();
        };
        window.addEventListener("focus", sync);
        window.addEventListener("languagechange", sync);
        window.addEventListener("pageshow", sync);
        document.addEventListener("visibilitychange", sync);
        return () => {
          window.removeEventListener("focus", sync);
          window.removeEventListener("languagechange", sync);
          window.removeEventListener("pageshow", sync);
          document.removeEventListener("visibilitychange", sync);
        };
      },
      [environment, preferredLocale],
    ),
    getLocale,
    getLocale,
  );
  useEffect(() => {
    if (document.documentElement.lang === locale) return;
    document.documentElement.lang = locale;
    void router.invalidate({
      filter: ({ routeId }) => routeId === "__root__" || routeId === "/_workspace/dashboard",
    });
  }, [locale, router]);

  return (
    <SnackbarProvider closeLabel={m.dashboard_snackbar_close()}>
      <OverlayProvider>
        <DashboardEditorContent {...props} preferredLocale={preferredLocale} />
      </OverlayProvider>
    </SnackbarProvider>
  );
}

function DashboardEditorContent({
  resumeId,
  activeSection: requestedSection,
  avatarUrl,
  document,
  documentRevision,
  documentConflict,
  setDocument,
  publishedRevision = documentRevision,
  publishedPayload,
  discoverable = false,
  publicUrlEnabled = true,
  shareToken = null,
  handle,
  published,
  publicationSource,
  preferredLocale,
}: DashboardEditorProps & { readonly preferredLocale: LanguagePreference }) {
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
  const [pdfExportSession, setPdfExportSession] = useState(0);
  const [pdfSelection, setPdfSelection] = useState<CvPdfExportSelection | null>(null);
  const editor = useRef<HTMLDivElement>(null);
  const confirmation = useRef<AbortController | null>(null);
  const tab = useSearch({ from: "/_workspace/dashboard", select: (search) => search.tab });
  const navigate = useNavigate();
  const { create } = useSnackbar();
  const updateIdentity = useWorkspaceIdentity();
  useLayoutEffect(
    () => () => confirmation.current?.abort({ activeSection, resumeId, tab }),
    [activeSection, resumeId, tab],
  );
  const positions = useMemo(
    () => orderItems(document.positions, document.positionOrder),
    [document],
  );
  const projects = useMemo(() => orderItems(document.projects, document.projectOrder), [document]);
  const educations = useMemo(
    () => orderItems(document.educations, document.educationOrder),
    [document],
  );
  const certifications = useMemo(
    () => orderItems(document.certifications, document.certificationOrder),
    [document],
  );
  const papers = useMemo(() => orderItems(document.papers, document.paperOrder), [document]);
  const awards = useMemo(() => orderItems(document.awards, document.awardOrder), [document]);
  const profile = document.profile;
  const cvPdfData = useMemo<CvPdfData>(() => {
    const enabled = new Set(
      document.sectionLayout.filter((section) => section.enabled).map(({ id }) => id),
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
    onRequestDelete: handleRequestDelete,
    callbacks: useMemo(
      () => ({
        onAddCertificationSuccess: () =>
          create({ message: m.dashboard_snackbar_certification_added() }),
        onAddPaperSuccess: () => create({ message: m.dashboard_snackbar_paper_added() }),
        onAddAwardSuccess: () => create({ message: m.dashboard_snackbar_award_added() }),
        onAddEducationSuccess: () => create({ message: m.dashboard_snackbar_education_added() }),
        onAddPositionSuccess: () => create({ message: m.dashboard_snackbar_position_added() }),
        onAddProjectSuccess: () =>
          create({
            message:
              activeSection === "openSource"
                ? m.dashboard_snackbar_contribution_added()
                : m.dashboard_snackbar_project_added(),
          }),
        onDeleteCertificationSuccess: () =>
          create({ message: m.dashboard_snackbar_certification_deleted() }),
        onDeletePaperSuccess: () => create({ message: m.dashboard_snackbar_paper_deleted() }),
        onDeleteAwardSuccess: () => create({ message: m.dashboard_snackbar_award_deleted() }),
        onDeleteEducationSuccess: () =>
          create({ message: m.dashboard_snackbar_education_deleted() }),
        onDeletePositionSuccess: () => create({ message: m.dashboard_snackbar_position_deleted() }),
        onDeleteProjectSuccess: () =>
          create({
            message:
              activeSection === "openSource"
                ? m.dashboard_snackbar_contribution_deleted()
                : m.dashboard_snackbar_project_deleted(),
          }),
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
        onUpdateProjectSuccess: () =>
          create({
            message:
              activeSection === "openSource"
                ? m.dashboard_snackbar_contribution_updated()
                : m.dashboard_snackbar_project_updated(),
          }),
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
      [activeSection, create],
    ),
    document,
    documentRevision,
    documentConflict,
    onSavingChange: useTrackWork(documentSaveKey),
    publishedRevision,
    published,
    shareToken,
    publicUrlEnabled,
    setDocument,
  });

  const handleAvatarChange = useCallback(
    async (file: File | null) => {
      try {
        updateIdentity({ avatarUrl: await updateAvatar(avatarUrl, file) });
        create({
          message: file
            ? m.dashboard_snackbar_avatar_updated()
            : m.dashboard_snackbar_avatar_removed(),
        });
        return true;
      } catch (error) {
        if (error instanceof AvatarConflictError) {
          updateIdentity({ avatarUrl: error.avatarUrl ?? undefined });
          if (file) throw error;
          create({ message: m.profile_form_avatar_conflict(), variant: "danger" });
        }
        return false;
      }
    },
    [avatarUrl, create, updateIdentity],
  );

  function openConfirmation(
    props: Omit<ComponentProps<typeof ConfirmModal>, "open" | "onResolve" | "onClosed" | "signal">,
  ) {
    if (confirmation.current) return Promise.resolve(false);
    const request = new AbortController();
    confirmation.current = request;
    return flushSync(() =>
      overlay.openAsync<boolean>(({ isOpen, close, unmount }) => (
        <ConfirmModal
          {...props}
          open={isOpen}
          signal={request.signal}
          onClosed={unmount}
          onResolve={(confirmed) => {
            if (confirmation.current !== request) return;
            confirmation.current = null;
            close(confirmed);
            if (!isOpen) unmount();
          }}
        />
      )),
    );
  }

  function openPreview(intent: "public" | "unlisted" | "retry", trigger?: HTMLButtonElement) {
    const target = intent === "retry" ? actions.retryPublicUrlEnabled : intent === "public";
    if (target === undefined) return Promise.resolve(false);
    const expectedPublication = published ? { shareToken, publicUrlEnabled } : null;
    return openConfirmation({
      cancelLabel: m.dashboard_review_close(),
      confirmLabel: m.dashboard_review_publish(),
      description: (
        <>
          {m.dashboard_review_description()}{" "}
          <strong>
            {m.profile_form_visibility()}: {visibilityLabel(target ? "public" : "unlisted")}
          </strong>
        </>
      ),
      errorLabel: m.dashboard_review_failed(),
      finalFocus: () => {
        if (trigger?.isConnected) return trigger;
        return (
          editor.current?.querySelector<HTMLButtonElement>(
            '[aria-describedby="cv-visibility-description"]',
          ) ?? true
        );
      },
      onConfirm: () =>
        intent === "retry"
          ? actions.retryPublication(expectedPublication)
          : actions.publish(target, expectedPublication),
      size: "large",
      title: m.dashboard_review_title(),
      children: (footer) => (
        <DashboardDeferredContent
          load={loadCvPreview}
          componentProps={{ document, avatarUrl, username: handle, publishedPayload, footer }}
        />
      ),
    });
  }

  const handleVisibilityChange = (nextVisibility: CvVisibility) => {
    if (nextVisibility === "private") return actions.unpublish();
    return openPreview(nextVisibility);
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
    setPdfExportSession((session) => session + 1);
    setPdfExportOptionsOpen(true);
  }, []);

  const handleExportPdfSelection = useCallback(
    async (selection: CvPdfExportSelection) => {
      setPdfSelection(selection);
      let exporter: Awaited<ReturnType<typeof loadCvPdfExporter>> | undefined;
      try {
        exporter = await loadCvPdfExporter();
        const result = await exporter.exportCvPdf(applyCvPdfExportSelection(cvPdfData, selection));
        if (result === "cancelled") return true;
        create({
          message:
            result === "shared"
              ? m.dashboard_snackbar_pdf_ready()
              : m.dashboard_snackbar_pdf_exported(),
        });
        return true;
      } catch (error) {
        create({
          message:
            exporter && error instanceof exporter.PdfAvatarError
              ? `${m.profile_form_export_pdf_options_profile_image()}: ${m.dashboard_snackbar_pdf_export_failed()}`
              : m.dashboard_snackbar_pdf_export_failed(),
          variant: "danger",
        });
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

  function handleRequestDelete({ id, type, confirm }: CvDeleteRequest) {
    const deletion = match(type)
      .with("certification", () => ({
        section: m.dashboard_certifications(),
        title: m.dashboard_confirm_delete_certification(),
        message: certifications.find((item) => item.id === id)?.name,
      }))
      .with("paper", () => ({
        section: m.dashboard_papers(),
        title: m.dashboard_confirm_delete_paper(),
        message: papers.find((item) => item.id === id)?.title,
      }))
      .with("award", () => ({
        section: m.cv_awards(),
        title: m.dashboard_confirm_delete_award(),
        message: awards.find((item) => item.id === id)?.title,
      }))
      .with("education", () => ({
        section: m.dashboard_education(),
        title: m.dashboard_confirm_delete_education(),
        message: educations.find((item) => item.id === id)?.institution,
      }))
      .with("position", () => {
        const position = positions.find((item) => item.id === id);
        return {
          section: m.dashboard_experience(),
          title: m.dashboard_confirm_delete_position(),
          message: position && [position.company, position.role].join(" · "),
        };
      })
      .with("project", () => {
        const project = projects.find((item) => item.id === id);
        const isContribution = project?.section === "openSource";
        return {
          section: isContribution ? m.cv_open_source() : m.dashboard_projects(),
          title: isContribution
            ? m.dashboard_confirm_delete_contribution()
            : m.dashboard_confirm_delete_project(),
          message: project?.title,
        };
      })
      .exhaustive();
    const card = editor.current?.querySelector("[data-dashboard-list-card]");
    const triggers = Array.from(
      card?.querySelectorAll<HTMLButtonElement>("[data-dashboard-delete-id]") ?? [],
    );
    const index = triggers.findIndex((button) => button.dataset.dashboardDeleteId === id);
    const trigger = triggers[index];
    void openConfirmation({
      cancelLabel: m.dashboard_confirm_cancel(),
      closeLabel: m.dashboard_confirm_delete_close({ section: deletion.section }),
      confirmLabel: m.dashboard_confirm_delete(),
      errorLabel: m.dashboard_errors_save_failed(),
      finalFocus: () => {
        if (trigger?.isConnected) return trigger;
        if (!card?.isConnected) return true;
        const buttons = card.querySelectorAll<HTMLButtonElement>("[data-dashboard-edit-id]");
        return (
          buttons[index] ??
          buttons[index - 1] ??
          card.querySelector<HTMLButtonElement>("[data-dashboard-add]") ??
          true
        );
      },
      onConfirm: async () => (await confirm()).draftSaved,
      size: "small",
      title: deletion.title,
      variant: "critical",
      children: (footer) => (
        <>
          <Dialog.Body>
            <Dialog.Description className="mt-0 wrap-anywhere">
              {deletion.message}
            </Dialog.Description>
          </Dialog.Body>
          {footer}
        </>
      ),
    });
  }

  let visibility: "public" | "unlisted" | "private" = "private";
  if (published) visibility = publicUrlEnabled ? "public" : "unlisted";

  return (
    <Box className={styles.ready} data-dashboard-ready="" ref={editor}>
      <>
        {actions.publicationError ? (
          <Callout className="mb-dimension-3" tone="warning">
            <p>{actions.publicationError}</p>
            {actions.retryPublicUrlEnabled !== undefined ? (
              <Button
                loading={actions.publishing}
                onClick={(event) => void openPreview("retry", event.currentTarget)}
                type="button"
                variant="outline"
              >
                {m.dashboard_retry_publication()}
              </Button>
            ) : null}
          </Callout>
        ) : null}
        <DashboardEditPanel
          publicationSource={publicationSource}
          actions={actions}
          activeSection={activeSection}
          sectionLayout={document.sectionLayout}
          avatarFallback={handle}
          avatarUrl={avatarUrl}
          certifications={certifications}
          papers={papers}
          awards={awards}
          educations={educations}
          onPreferredLocaleChange={handlePreferredLocaleChange}
          onAvatarChange={handleAvatarChange}
          onAvatarRemove={() => handleAvatarChange(null)}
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
          visibility={visibility}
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

      <PdfExportOptionsModal
        key={pdfExportSession}
        data={cvPdfData}
        initialSelection={pdfSelection ?? undefined}
        onConfirm={handleExportPdfSelection}
        onOpenChange={setPdfExportOptionsOpen}
        open={pdfExportOptionsOpen}
      />
    </Box>
  );
}

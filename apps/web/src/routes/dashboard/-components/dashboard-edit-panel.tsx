import { DashboardPanelHeading } from "./dashboard-panel-heading";
import type {
  CvCertification,
  CvPaper,
  CvAward,
  CvEducation,
  CvPosition,
  CvProfile,
  CvProject,
  CvSectionLayout,
  CvAppearance,
} from "@working-cv/cv-document";
import { Box } from "@working-cv/design-system";
import type { ReactNode } from "react";
import type { CvSaveResult } from "~/hooks/use-cv-mutations";
import { match } from "ts-pattern";
import type { ProfileImportData } from "~/lib/profile-import";
import type { LanguagePreference } from "~/lib/i18n/language-preference";
import { formatCertificationDateRange, formatCvDateRange } from "~/lib/cv-date";
import { formatEmploymentType } from "~/lib/employment-type";
import { formatCvDuration } from "~/lib/i18n/cv-duration";
import { m } from "~/paraglide/messages";
import { DASHBOARD_LAYOUT_PANEL, DASHBOARD_LAYOUT_SECTION } from "./dashboard-layout-measurement";
import type { DashboardEditorSection } from "./dashboard-sections";
import { RecognitionForm } from "./recognition-form";
import { CertificationForm } from "./certification-form";
import { EducationForm } from "./education-form";
import { ExperienceTimelineSetting } from "./experience-timeline-setting";
import { ListSectionEditor } from "./list-section-editor";
import { PositionForm } from "./position-form";
import { ProfileForm } from "./profile-form";
import { ProfileSettingsForm } from "./profile-settings-form";
import type { CvVisibility } from "./profile-settings-copy";
import { CvSectionLayoutForm } from "./cv-section-layout-form";
import { ProjectForm } from "./project-form";

type ProfilePayload = CvProfile;
type CertificationPayload = Omit<CvCertification, "id">;
type PaperPayload = Omit<CvPaper, "id">;
type AwardPayload = Omit<CvAward, "id">;
type EducationPayload = Omit<CvEducation, "id">;
type PositionPayload = Omit<CvPosition, "id">;
type ProjectPayload = Omit<CvProject, "id">;
type SaveResult = Promise<CvSaveResult>;

interface DashboardEditActions {
  readonly addCertification?: (data: CertificationPayload) => SaveResult;
  readonly addPaper?: (data: PaperPayload) => SaveResult;
  readonly addAward?: (data: AwardPayload) => SaveResult;
  readonly addEducation?: (data: EducationPayload) => SaveResult;
  readonly addPosition: (data: PositionPayload) => SaveResult;
  readonly addProject: (data: ProjectPayload) => SaveResult;
  readonly importProfileData?: (data: ProfileImportData) => SaveResult;
  readonly deleteCertification?: (id: string) => void;
  readonly deletePaper?: (id: string) => void;
  readonly deleteAward?: (id: string) => void;
  readonly deleteEducation?: (id: string) => void;
  readonly deletePosition: (id: string) => void;
  readonly deleteProject: (id: string) => void;
  readonly reorderCertifications?: (fromIndex: number, toIndex: number) => Promise<boolean> | void;
  readonly reorderPapers?: (fromIndex: number, toIndex: number) => Promise<boolean> | void;
  readonly reorderAwards?: (fromIndex: number, toIndex: number) => Promise<boolean> | void;
  readonly reorderEducations?: (fromIndex: number, toIndex: number) => Promise<boolean> | void;
  readonly reorderPositions: (fromIndex: number, toIndex: number) => Promise<boolean> | void;
  readonly reorderProjects: (
    section: "projects" | "openSource",
    fromIndex: number,
    toIndex: number,
  ) => Promise<boolean> | void;
  readonly saveProfile: (data: ProfilePayload) => SaveResult;
  readonly setExperienceTimelineVisibility: (visible: boolean) => SaveResult;
  readonly setSectionLayout: (layout: CvSectionLayout) => SaveResult;
  readonly setAppearance?: (appearance: CvAppearance) => SaveResult;
  readonly updateCertification?: (args: {
    readonly data: CertificationPayload;
    readonly id: string;
  }) => SaveResult;
  readonly updatePaper?: (args: { readonly data: PaperPayload; readonly id: string }) => SaveResult;
  readonly updateAward?: (args: { readonly data: AwardPayload; readonly id: string }) => SaveResult;
  readonly updateEducation?: (args: {
    readonly data: EducationPayload;
    readonly id: string;
  }) => SaveResult;
  readonly updatePosition: (args: {
    readonly data: PositionPayload;
    readonly id: string;
  }) => SaveResult;
  readonly updateProject: (args: {
    readonly data: ProjectPayload;
    readonly id: string;
  }) => SaveResult;
}

interface DashboardEditPanelProps {
  readonly actions: DashboardEditActions;
  readonly fetchError?: string | null;
  readonly activeSection: DashboardEditorSection;
  readonly sectionLayout?: CvSectionLayout;
  readonly appearance?: CvAppearance;
  readonly avatarFallback?: string;
  readonly avatarUrl?: string;
  readonly certifications?: CvCertification[];
  readonly papers?: CvPaper[];
  readonly awards?: CvAward[];
  readonly discoverable?: boolean;
  readonly shareToken?: string | null;
  readonly visibility?: CvVisibility;
  readonly educations?: CvEducation[];
  readonly onAvatarChange?: (file: File) => Promise<boolean>;
  readonly onAvatarRemove?: () => Promise<boolean>;
  readonly onDeleteAccount?: () => Promise<void>;
  readonly onExportData?: () => Promise<void>;
  readonly onExportPdf?: () => Promise<void>;
  readonly onExportPdfIntent?: () => void;
  readonly onDiscoverabilityChange?: (discoverable: boolean) => Promise<boolean | void>;
  readonly onRotateShareToken?: () => Promise<string | void>;
  readonly onVisibilityChange?: (visibility: CvVisibility) => Promise<boolean | void>;
  readonly positions: CvPosition[];
  readonly onPreferredLocaleChange?: (locale: LanguagePreference) => Promise<boolean | void>;
  readonly onUsernameChange: (username: string) => Promise<boolean | void>;
  readonly profile: CvProfile | null;
  readonly preferredLocale?: LanguagePreference;
  readonly projects: CvProject[];
  readonly username: string;
}

export function DashboardEditPanel({
  activeSection,
  sectionLayout,
  actions,
  fetchError,
  appearance,
  avatarFallback,
  avatarUrl,
  certifications = [],
  papers = [],
  awards = [],
  discoverable = false,
  shareToken = null,
  visibility = "private",
  onRotateShareToken,
  onVisibilityChange,
  educations = [],
  onAvatarChange,
  onAvatarRemove,
  onDeleteAccount,
  onExportData,
  onExportPdf,
  onExportPdfIntent,
  onDiscoverabilityChange,
  positions,
  onPreferredLocaleChange,
  onUsernameChange,
  profile,
  preferredLocale = "auto",
  projects,
  username,
}: DashboardEditPanelProps) {
  return (
    <Box {...{ [DASHBOARD_LAYOUT_PANEL]: "", [DASHBOARD_LAYOUT_SECTION]: activeSection }}>
      <DashboardPanelHeading section={activeSection} />
      {match(activeSection)
        .with("profile", () => (
          <section
            aria-label={m.dashboard_edit_profile()}
            className="overflow-hidden rounded-container border border-border bg-background-layer-elevated"
          >
            <PanelBody>
              <ProfileForm
                avatarFallback={avatarFallback}
                avatarUrl={avatarUrl}
                initial={profile}
                onAvatarChange={onAvatarChange}
                onAvatarRemove={onAvatarRemove}
                onSave={async (data) => (await actions.saveProfile(data)).draftSaved}
              />
            </PanelBody>
          </section>
        ))
        .with("settings", () => (
          <section aria-label={m.dashboard_profile_settings()}>
            <PanelBody>
              <ProfileSettingsForm
                layoutEditor={
                  <CvSectionLayoutForm layout={sectionLayout} onSave={actions.setSectionLayout} />
                }
                appearance={appearance}
                previewName={profile?.displayName ?? undefined}
                previewHeadline={profile?.headline ?? undefined}
                onDeleteAccount={onDeleteAccount}
                onExportData={onExportData}
                onExportPdf={onExportPdf}
                onExportPdfIntent={onExportPdfIntent}
                discoverable={discoverable}
                onDiscoverabilityChange={onDiscoverabilityChange}
                onRotateShareToken={onRotateShareToken}
                onVisibilityChange={onVisibilityChange}
                shareToken={shareToken}
                onImportProfileData={
                  actions.importProfileData
                    ? async (data) => (await actions.importProfileData?.(data))?.draftSaved ?? false
                    : undefined
                }
                onAppearanceChange={
                  actions.setAppearance
                    ? async (value) => (await actions.setAppearance?.(value))?.draftSaved ?? false
                    : undefined
                }
                onPreferredLocaleChange={onPreferredLocaleChange}
                onUsernameChange={onUsernameChange}
                preferredLocale={preferredLocale}
                username={username}
                visibility={visibility}
              />
            </PanelBody>
          </section>
        ))
        .with("educations", () => (
          <section aria-label={m.dashboard_education()}>
            <PanelBody>
              <ListSectionEditor
                error={fetchError}
                addLabel={m.dashboard_add_education()}
                deleteLabel={m.dashboard_delete()}
                editLabel={m.dashboard_edit()}
                emptyLabel={m.cv_empty_education()}
                getDescription={(education) =>
                  [
                    education.degree,
                    education.fieldOfStudy,
                    education.doubleMajor
                      ? `${m.education_form_double_major()}: ${education.doubleMajor}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || null
                }
                getMetadata={(education) =>
                  formatCvDateRange(education, m.cv_present(), {
                    durationLabel: formatCvDuration,
                  }) ||
                  education.location ||
                  null
                }
                getTitle={(education) => education.institution}
                items={educations}
                onReorder={actions.reorderEducations ?? (() => undefined)}
                onRequestDelete={actions.deleteEducation ?? (() => undefined)}
                renderEditor={({ inDialog, item, mode, onCancel, onDone }) => (
                  <EducationForm
                    initial={item ?? undefined}
                    inDialog={inDialog}
                    key={item?.id ?? "education-new"}
                    mode={mode === "edit" ? "edit" : undefined}
                    onCancel={onCancel}
                    onSave={async (data) => {
                      const saved = item
                        ? await actions.updateEducation?.({ data, id: item.id })
                        : await actions.addEducation?.(data);
                      if (saved?.draftSaved) onDone();
                      return saved?.draftSaved ?? false;
                    }}
                  />
                )}
              />
            </PanelBody>
          </section>
        ))
        .with("certifications", () => (
          <section aria-label={m.dashboard_certifications()}>
            <PanelBody>
              <ListSectionEditor
                error={fetchError}
                addLabel={m.dashboard_add_certification()}
                deleteLabel={m.dashboard_delete()}
                editLabel={m.dashboard_edit()}
                emptyLabel={m.cv_empty_certifications()}
                getDescription={(certification) => certification.issuer}
                getMetadata={formatCertificationDateRange}
                getTitle={(certification) => certification.name}
                items={certifications}
                onReorder={actions.reorderCertifications ?? (() => undefined)}
                onRequestDelete={actions.deleteCertification ?? (() => undefined)}
                renderEditor={({ inDialog, item, mode, onCancel, onDone }) => (
                  <CertificationForm
                    initial={item ?? undefined}
                    inDialog={inDialog}
                    key={item?.id ?? "certification-new"}
                    mode={mode === "edit" ? "edit" : undefined}
                    onCancel={onCancel}
                    onSave={async (data) => {
                      const saved = item
                        ? await actions.updateCertification?.({ data, id: item.id })
                        : await actions.addCertification?.(data);
                      if (saved?.draftSaved) onDone();
                      return saved?.draftSaved ?? false;
                    }}
                  />
                )}
              />
            </PanelBody>
          </section>
        ))
        .with("papers", () => (
          <section aria-label={m.dashboard_papers()}>
            <PanelBody>
              <ListSectionEditor
                error={fetchError}
                addLabel={m.dashboard_add_paper()}
                deleteLabel={m.dashboard_delete()}
                editLabel={m.dashboard_edit()}
                emptyLabel={m.cv_empty_papers()}
                getDescription={(paper) => paper.venue ?? null}
                getMetadata={(paper) => paper.startDate ?? null}
                getTitle={(paper) => paper.title}
                items={papers}
                onReorder={actions.reorderPapers ?? (() => undefined)}
                onRequestDelete={actions.deletePaper ?? (() => undefined)}
                renderEditor={({ inDialog, item, mode, onCancel, onDone }) => (
                  <RecognitionForm
                    initial={item ?? undefined}
                    inDialog={inDialog}
                    key={item?.id ?? "paper-new"}
                    mode={mode === "edit" ? "edit" : undefined}
                    onCancel={onCancel}
                    onSave={async (data) => {
                      const saved = item
                        ? await actions.updatePaper?.({ data, id: item.id })
                        : await actions.addPaper?.(data);
                      if (saved?.draftSaved) onDone();
                      return saved?.draftSaved ?? false;
                    }}
                  />
                )}
              />
            </PanelBody>
          </section>
        ))
        .with("awards", () => (
          <section aria-label={m.cv_awards()}>
            <PanelBody>
              <ListSectionEditor
                error={fetchError}
                addLabel={m.award_form_add()}
                deleteLabel={m.dashboard_delete()}
                editLabel={m.dashboard_edit()}
                emptyLabel={m.cv_empty_awards()}
                getDescription={(award) => award.issuer ?? null}
                getMetadata={(award) => award.startDate ?? null}
                getTitle={(award) => award.title}
                items={awards}
                onReorder={actions.reorderAwards ?? (() => undefined)}
                onRequestDelete={actions.deleteAward ?? (() => undefined)}
                renderEditor={({ inDialog, item, mode, onCancel, onDone }) => (
                  <RecognitionForm
                    kind="award"
                    initial={item ?? undefined}
                    inDialog={inDialog}
                    key={item?.id ?? "award-new"}
                    mode={mode === "edit" ? "edit" : undefined}
                    onCancel={onCancel}
                    onSave={async (data) => {
                      const saved = item
                        ? await actions.updateAward?.({ data, id: item.id })
                        : await actions.addAward?.(data);
                      if (saved?.draftSaved) onDone();
                      return saved?.draftSaved ?? false;
                    }}
                  />
                )}
              />
            </PanelBody>
          </section>
        ))
        .with("positions", () => (
          <section aria-label={m.dashboard_experience()}>
            <PanelBody>
              <Box className="space-y-dimension-3">
                <ExperienceTimelineSetting
                  onChange={async (value) =>
                    (await actions.setExperienceTimelineVisibility(value)).draftSaved
                  }
                  positions={positions.filter((item) => item.showInCv)}
                  visible={profile?.showExperienceTimeline ?? false}
                />
                <ListSectionEditor
                  error={fetchError}
                  addLabel={m.dashboard_add_position()}
                  deleteLabel={m.dashboard_delete()}
                  editLabel={m.dashboard_edit()}
                  emptyLabel={m.cv_empty_experience()}
                  getDescription={(position) =>
                    [
                      position.company,
                      formatEmploymentType(position.employmentType),
                      position.location,
                    ]
                      .filter(Boolean)
                      .join(" · ")
                  }
                  getMetadata={(position) =>
                    formatCvDateRange(position, m.cv_present(), {
                      durationLabel: formatCvDuration,
                    })
                  }
                  getTitle={(position) => position.role}
                  items={positions}
                  onReorder={actions.reorderPositions}
                  onRequestDelete={actions.deletePosition}
                  renderEditor={({ inDialog, item, mode, onCancel, onDone }) => (
                    <PositionForm
                      initial={item ?? undefined}
                      inDialog={inDialog}
                      key={item?.id ?? "position-new"}
                      mode={mode === "edit" ? "edit" : undefined}
                      onCancel={onCancel}
                      onSave={async (data) => {
                        const saved = item
                          ? await actions.updatePosition({ data, id: item.id })
                          : await actions.addPosition(data);
                        if (saved.draftSaved) onDone();
                        return saved.draftSaved;
                      }}
                    />
                  )}
                />
              </Box>
            </PanelBody>
          </section>
        ))
        .with("projects", "openSource", (section) => (
          <section
            aria-label={section === "openSource" ? m.cv_open_source() : m.dashboard_projects()}
          >
            <PanelBody>
              <ListSectionEditor
                error={fetchError}
                addLabel={
                  section === "openSource" ? m.cv_add_open_source() : m.dashboard_add_project()
                }
                deleteLabel={m.dashboard_delete()}
                editLabel={m.dashboard_edit()}
                emptyLabel={
                  section === "openSource" ? m.cv_empty_open_source() : m.cv_empty_projects()
                }
                getDescription={(project) => project.kind || project.url || null}
                getMetadata={(project) =>
                  formatCvDateRange(project, m.cv_present(), {
                    durationLabel: formatCvDuration,
                  })
                }
                getTitle={(project) => project.title}
                items={projects.filter((project) => (project.section ?? "projects") === section)}
                key={section}
                onReorder={(from, to) => actions.reorderProjects(section, from, to)}
                onRequestDelete={actions.deleteProject}
                renderEditor={({ inDialog, item, mode, onCancel, onDone }) => (
                  <ProjectForm
                    initial={item ?? undefined}
                    inDialog={inDialog}
                    key={item?.id ?? "project-new"}
                    mode={mode === "edit" ? "edit" : undefined}
                    onCancel={onCancel}
                    onSave={async (data) => {
                      const saved = item
                        ? await actions.updateProject({
                            data: { ...data, section: item.section },
                            id: item.id,
                          })
                        : await actions.addProject(
                            section === "openSource" ? { ...data, section } : data,
                          );
                      if (saved.draftSaved) onDone();
                      return saved.draftSaved;
                    }}
                  />
                )}
              />
            </PanelBody>
          </section>
        ))
        .exhaustive()}
    </Box>
  );
}

function PanelBody({ children }: { readonly children: ReactNode }) {
  return <Box>{children}</Box>;
}

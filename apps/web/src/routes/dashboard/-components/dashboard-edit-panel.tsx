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
import { Box, Callout, VStack } from "@working-cv/design-system";
import type { ReactNode } from "react";
import { arrayMove } from "@dnd-kit/sortable";
import type { useCvMutations } from "~/hooks/use-cv-mutations";
import { match } from "ts-pattern";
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

interface DashboardEditPanelProps {
  readonly publicationSource: ReactNode;
  readonly actions: ReturnType<typeof useCvMutations>;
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
  publicationSource,
  activeSection,
  sectionLayout,
  actions,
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
  async function reorder(
    section: "positions" | "educations" | "awards" | "certifications" | "papers",
    items: { id: string }[],
    from: number,
    to: number,
  ) {
    const ids = arrayMove(items, from, to).map(({ id }) => id);
    return (await actions.reorder(section, ids)).draftSaved;
  }

  return (
    <VStack gap="x3">
      {actions.fetchError ? (
        <Callout
          className="border border-stroke-critical"
          data-dashboard-fetch-error=""
          tone="critical"
        >
          {actions.fetchError}
        </Callout>
      ) : null}
      <Box {...{ [DASHBOARD_LAYOUT_PANEL]: "", [DASHBOARD_LAYOUT_SECTION]: activeSection }}>
        <DashboardPanelHeading section={activeSection} />
        {match(activeSection)
          .with("profile", () => (
            <section
              aria-label={m.dashboard_edit_profile()}
              className="overflow-hidden rounded-container border border-border bg-background-layer-elevated"
            >
              <Box>
                <ProfileForm
                  avatarFallback={avatarFallback}
                  avatarUrl={avatarUrl}
                  initial={profile}
                  onAvatarChange={onAvatarChange}
                  onAvatarRemove={onAvatarRemove}
                  onSave={async (data) => (await actions.saveProfile(data)).draftSaved}
                />
              </Box>
            </section>
          ))
          .with("settings", () => (
            <section aria-label={m.dashboard_profile_settings()}>
              <Box>
                <ProfileSettingsForm
                  publicationSource={publicationSource}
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
                  onImportProfileData={async (data) =>
                    (await actions.importProfileData(data)).draftSaved
                  }
                  onAppearanceChange={async (value) =>
                    (await actions.setAppearance(value)).draftSaved
                  }
                  onPreferredLocaleChange={onPreferredLocaleChange}
                  onUsernameChange={onUsernameChange}
                  preferredLocale={preferredLocale}
                  username={username}
                  visibility={visibility}
                />
              </Box>
            </section>
          ))
          .with("educations", () => (
            <section aria-label={m.dashboard_education()}>
              <Box>
                <ListSectionEditor
                  error={actions.fetchError}
                  addLabel={m.dashboard_add_education()}
                  editLabel={m.education_form_update()}
                  emptyLabel={m.cv_empty_education()}
                  getDescription={({ degree, fieldOfStudy, doubleMajor }) => {
                    const primary = [degree, fieldOfStudy].filter(Boolean).join(" · ");
                    if (!primary && !doubleMajor) return null;
                    return (
                      <span className="break-keep">
                        {primary}
                        {primary && doubleMajor ? (
                          <span className="hidden @lg:inline"> · </span>
                        ) : null}
                        {doubleMajor ? (
                          <span className="block max-w-full align-top @lg:inline-block">
                            {m.education_form_double_major()}: {doubleMajor}
                          </span>
                        ) : null}
                      </span>
                    );
                  }}
                  getMetadata={(education) =>
                    formatCvDateRange(education, m.cv_present(), {
                      durationLabel: formatCvDuration,
                    }) ||
                    education.location ||
                    null
                  }
                  getTitle={(education) => education.institution}
                  items={educations}
                  onReorder={(from, to) => reorder("educations", educations, from, to)}
                  onRequestDelete={actions.requestDeleteEducation}
                  renderEditor={({ inDialog, item, mode, onCancel, onDone }) => (
                    <EducationForm
                      initial={item ?? undefined}
                      inDialog={inDialog}
                      key={item?.id ?? "education-new"}
                      mode={mode === "edit" ? "edit" : undefined}
                      onCancel={onCancel}
                      onSave={async (data) => {
                        const saved = item
                          ? await actions.updateEducation({ data, id: item.id })
                          : await actions.addEducation(data);
                        if (saved.draftSaved) onDone();
                        return saved.draftSaved;
                      }}
                    />
                  )}
                />
              </Box>
            </section>
          ))
          .with("certifications", () => (
            <section aria-label={m.dashboard_certifications()}>
              <Box>
                <ListSectionEditor
                  error={actions.fetchError}
                  addLabel={m.dashboard_add_certification()}
                  editLabel={m.certification_form_update()}
                  emptyLabel={m.cv_empty_certifications()}
                  getDescription={(certification) => certification.issuer}
                  getMetadata={formatCertificationDateRange}
                  getTitle={(certification) => certification.name}
                  items={certifications}
                  onReorder={(from, to) => reorder("certifications", certifications, from, to)}
                  onRequestDelete={actions.requestDeleteCertification}
                  renderEditor={({ inDialog, item, mode, onCancel, onDone }) => (
                    <CertificationForm
                      initial={item ?? undefined}
                      inDialog={inDialog}
                      key={item?.id ?? "certification-new"}
                      mode={mode === "edit" ? "edit" : undefined}
                      onCancel={onCancel}
                      onSave={async (data) => {
                        const saved = item
                          ? await actions.updateCertification({ data, id: item.id })
                          : await actions.addCertification(data);
                        if (saved.draftSaved) onDone();
                        return saved.draftSaved;
                      }}
                    />
                  )}
                />
              </Box>
            </section>
          ))
          .with("papers", () => (
            <section aria-label={m.dashboard_papers()}>
              <Box>
                <ListSectionEditor
                  error={actions.fetchError}
                  addLabel={m.dashboard_add_paper()}
                  editLabel={m.paper_form_update()}
                  emptyLabel={m.cv_empty_papers()}
                  getDescription={(paper) => paper.venue ?? null}
                  getMetadata={(paper) => paper.startDate ?? null}
                  getTitle={(paper) => paper.title}
                  items={papers}
                  onReorder={(from, to) => reorder("papers", papers, from, to)}
                  onRequestDelete={actions.requestDeletePaper}
                  renderEditor={({ inDialog, item, mode, onCancel, onDone }) => (
                    <RecognitionForm
                      initial={item ?? undefined}
                      inDialog={inDialog}
                      key={item?.id ?? "paper-new"}
                      mode={mode === "edit" ? "edit" : undefined}
                      onCancel={onCancel}
                      onSave={async (data) => {
                        const saved = item
                          ? await actions.updatePaper({ data, id: item.id })
                          : await actions.addPaper(data);
                        if (saved.draftSaved) onDone();
                        return saved.draftSaved;
                      }}
                    />
                  )}
                />
              </Box>
            </section>
          ))
          .with("awards", () => (
            <section aria-label={m.cv_awards()}>
              <Box>
                <ListSectionEditor
                  error={actions.fetchError}
                  addLabel={m.award_form_add()}
                  editLabel={m.award_form_update()}
                  emptyLabel={m.cv_empty_awards()}
                  getDescription={(award) => award.issuer ?? null}
                  getMetadata={(award) => award.startDate ?? null}
                  getTitle={(award) => award.title}
                  items={awards}
                  onReorder={(from, to) => reorder("awards", awards, from, to)}
                  onRequestDelete={actions.requestDeleteAward}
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
                          ? await actions.updateAward({ data, id: item.id })
                          : await actions.addAward(data);
                        if (saved.draftSaved) onDone();
                        return saved.draftSaved;
                      }}
                    />
                  )}
                />
              </Box>
            </section>
          ))
          .with("positions", () => (
            <section aria-label={m.dashboard_experience()}>
              <Box>
                <Box className="space-y-dimension-3">
                  {positions.length > 0 ? (
                    <ExperienceTimelineSetting
                      onChange={async (value) =>
                        (await actions.setExperienceTimelineVisibility(value)).draftSaved
                      }
                      positions={positions.filter((item) => item.showInCv)}
                      visible={profile?.showExperienceTimeline ?? false}
                    />
                  ) : null}
                  <ListSectionEditor
                    error={actions.fetchError}
                    addLabel={m.dashboard_add_position()}
                    editLabel={m.position_form_update_position()}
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
                    onReorder={(from, to) => reorder("positions", positions, from, to)}
                    onRequestDelete={actions.requestDeletePosition}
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
              </Box>
            </section>
          ))
          .with("projects", "openSource", (section) => {
            const sectionProjects = projects.filter(
              (project) => (project.section ?? "projects") === section,
            );
            return (
              <section
                aria-label={section === "openSource" ? m.cv_open_source() : m.dashboard_projects()}
              >
                <Box>
                  <ListSectionEditor
                    error={actions.fetchError}
                    addLabel={
                      section === "openSource" ? m.cv_add_open_source() : m.dashboard_add_project()
                    }
                    editLabel={
                      section === "openSource"
                        ? m.cv_edit_open_source()
                        : m.project_form_update_project()
                    }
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
                    items={sectionProjects}
                    key={section}
                    onReorder={async (from, to) => {
                      const sorted = arrayMove(sectionProjects, from, to).values();
                      const ids = projects.map((project) =>
                        (project.section ?? "projects") === section
                          ? (sorted.next().value?.id ?? project.id)
                          : project.id,
                      );
                      return (await actions.reorder("projects", ids)).draftSaved;
                    }}
                    onRequestDelete={actions.requestDeleteProject}
                    renderEditor={({ inDialog, item, mode, onCancel, onDone }) => (
                      <ProjectForm
                        section={section}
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
                </Box>
              </section>
            );
          })
          .exhaustive()}
      </Box>
    </VStack>
  );
}

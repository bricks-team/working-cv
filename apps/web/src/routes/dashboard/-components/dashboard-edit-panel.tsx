import { Box } from "@working-cv/design-system";
import { lazy, Suspense, type ReactNode } from "react";
import { match } from "ts-pattern";
import type {
  CertificationData,
  EducationData,
  PositionData,
  ProfileData,
  ProjectData,
  SkillGroupData,
} from "~/lib/types";
import type { ProfileImportData } from "~/lib/profile-import";
import type { LanguagePreference } from "~/lib/i18n/language-preference";
import { formatCvDateRange } from "~/lib/cv-date";
import { formatEmploymentType } from "~/lib/employment-type";
import { formatCvDuration } from "~/lib/i18n/cv-duration";
import { skillCandidates } from "~/i18n/constants";
import { m } from "~/paraglide/messages";
import { DASHBOARD_LAYOUT_PANEL, DASHBOARD_LAYOUT_SECTION } from "./dashboard-layout-measurement";
import type { DashboardSection } from "./dashboard-sections";
import { CertificationForm } from "./certification-form";
import { EducationForm } from "./education-form";
import { ExperienceTimelineSetting } from "./experience-timeline-setting";
import { ListSectionEditor } from "./list-section-editor";
import { PositionForm } from "./position-form";
import { ProfileForm } from "./profile-form";

import { ProjectForm } from "./project-form";

// Settings sit off the main editing path, so their form stays out of the editor chunk.
const ProfileSettingsForm = lazy(async () => ({
  default: (await import("./profile-settings-form")).ProfileSettingsForm,
}));
import { SkillGroupForm } from "./skill-group-form";

type ProfilePayload = ProfileData;
type CertificationPayload = Omit<CertificationData, "id">;
type EducationPayload = Omit<EducationData, "id">;
type PositionPayload = Omit<PositionData, "id">;
type ProjectPayload = Omit<ProjectData, "id">;
type SkillGroupPayload = Omit<SkillGroupData, "id">;
type SaveResult = Promise<boolean | void>;

interface DashboardEditActions {
  readonly addCertification?: (data: CertificationPayload) => SaveResult;
  readonly addEducation?: (data: EducationPayload) => SaveResult;
  readonly addPosition: (data: PositionPayload) => SaveResult;
  readonly addProject: (data: ProjectPayload) => SaveResult;
  readonly addSkillGroup?: (data: SkillGroupPayload) => SaveResult;
  readonly importProfileData?: (data: ProfileImportData) => SaveResult;
  readonly deleteCertification?: (id: string) => void;
  readonly deleteEducation?: (id: string) => void;
  readonly deletePosition: (id: string) => void;
  readonly deleteProject: (id: string) => void;
  readonly deleteSkillGroup?: (id: string) => void;
  readonly reorderCertifications?: (fromIndex: number, toIndex: number) => void;
  readonly reorderEducations?: (fromIndex: number, toIndex: number) => void;
  readonly reorderPositions: (fromIndex: number, toIndex: number) => void;
  readonly reorderProjects: (fromIndex: number, toIndex: number) => void;
  readonly reorderSkillGroups?: (fromIndex: number, toIndex: number) => void;
  readonly saveProfile: (data: ProfilePayload) => SaveResult;
  readonly setExperienceTimelineVisibility: (visible: boolean) => SaveResult;
  readonly updateCertification?: (args: {
    readonly data: CertificationPayload;
    readonly id: string;
  }) => SaveResult;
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
  readonly updateSkillGroup?: (args: {
    readonly data: SkillGroupPayload;
    readonly id: string;
  }) => SaveResult;
}

interface DashboardEditPanelProps {
  readonly actions: DashboardEditActions;
  readonly activeSection: DashboardSection;
  readonly avatarFallback?: string;
  readonly avatarUrl?: string;
  readonly certifications?: CertificationData[];
  readonly skillGroups?: SkillGroupData[];
  readonly discoverable?: boolean;
  readonly publicUrlEnabled?: boolean;
  readonly shareToken?: string | null;
  readonly educations?: EducationData[];
  readonly onAvatarChange?: (file: File) => Promise<boolean>;
  readonly onAvatarRemove?: () => Promise<boolean>;
  readonly onDeleteAccount?: () => Promise<void>;
  readonly onExportData?: () => Promise<void>;
  readonly onExportPdf?: () => Promise<void>;
  readonly onExportPdfIntent?: () => void;
  readonly onDiscoverabilityChange?: (discoverable: boolean) => SaveResult;
  readonly onPublicUrlChange?: (enabled: boolean) => SaveResult;
  readonly onRotateShareToken?: () => Promise<string | void>;
  readonly positions: PositionData[];
  readonly onPublicationChange: (published: boolean) => SaveResult;
  readonly onPreferredLocaleChange?: (locale: LanguagePreference) => SaveResult;
  readonly onUsernameChange: (username: string) => SaveResult;
  readonly profile: ProfileData | null;
  readonly published: boolean;
  readonly preferredLocale?: LanguagePreference;
  readonly projects: ProjectData[];
  readonly username: string;
}

export function DashboardEditPanel({
  activeSection,
  actions,
  avatarFallback,
  avatarUrl,
  certifications = [],
  skillGroups = [],
  discoverable = false,
  publicUrlEnabled = true,
  shareToken = null,
  onPublicUrlChange,
  onRotateShareToken,
  educations = [],
  onAvatarChange,
  onAvatarRemove,
  onDeleteAccount,
  onExportData,
  onExportPdf,
  onExportPdfIntent,
  onDiscoverabilityChange,
  positions,
  onPublicationChange,
  onPreferredLocaleChange,
  onUsernameChange,
  profile,
  published,
  preferredLocale = "auto",
  projects,
  username,
}: DashboardEditPanelProps) {
  return (
    <Box {...{ [DASHBOARD_LAYOUT_PANEL]: "", [DASHBOARD_LAYOUT_SECTION]: activeSection }}>
      {match(activeSection)
        .with("profile", () => (
          <section
            aria-label={m.dashboard_edit_profile()}
            className="overflow-hidden rounded-container border border-border bg-background-layer-elevated"
          >
            <PanelTitle>{m.dashboard_edit_profile()}</PanelTitle>
            <PanelBody>
              <ProfileForm
                avatarFallback={avatarFallback}
                avatarUrl={avatarUrl}
                initial={profile}
                onAvatarChange={onAvatarChange}
                onAvatarRemove={onAvatarRemove}
                onSave={actions.saveProfile}
              />
            </PanelBody>
          </section>
        ))
        .with("settings", () => (
          <section
            aria-label={m.dashboard_profile_settings()}
            className="overflow-hidden rounded-container border border-border bg-background-layer-elevated"
          >
            <PanelTitle>{m.dashboard_profile_settings()}</PanelTitle>
            <PanelBody>
              <Suspense fallback={<Box aria-busy="true" className="min-h-96" />}>
                <ProfileSettingsForm
                  onDeleteAccount={onDeleteAccount}
                  onExportData={onExportData}
                  onExportPdf={onExportPdf}
                  onExportPdfIntent={onExportPdfIntent}
                  discoverable={discoverable}
                  onDiscoverabilityChange={onDiscoverabilityChange}
                  onPublicUrlChange={onPublicUrlChange}
                  onRotateShareToken={onRotateShareToken}
                  publicUrlEnabled={publicUrlEnabled}
                  shareToken={shareToken}
                  onImportProfileData={actions.importProfileData}
                  onPublicationChange={onPublicationChange}
                  onPreferredLocaleChange={onPreferredLocaleChange}
                  onUsernameChange={onUsernameChange}
                  published={published}
                  preferredLocale={preferredLocale}
                  username={username}
                />
              </Suspense>
            </PanelBody>
          </section>
        ))
        .with("educations", () => (
          <section aria-label={m.dashboard_education()}>
            <PanelTitle>{m.dashboard_education()}</PanelTitle>
            <PanelBody>
              <ListSectionEditor
                addLabel={m.dashboard_add_education()}
                deleteLabel={m.dashboard_delete()}
                editLabel={m.dashboard_edit()}
                emptyLabel={m.cv_empty_education()}
                getDescription={(education) =>
                  [education.degree, education.fieldOfStudy].filter(Boolean).join(" · ") || null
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
                      if (saved !== false) onDone();
                    }}
                  />
                )}
              />
            </PanelBody>
          </section>
        ))
        .with("certifications", () => (
          <section aria-label={m.dashboard_certifications()}>
            <PanelTitle>{m.dashboard_certifications()}</PanelTitle>
            <PanelBody>
              <ListSectionEditor
                addLabel={m.dashboard_add_certification()}
                deleteLabel={m.dashboard_delete()}
                editLabel={m.dashboard_edit()}
                emptyLabel={m.cv_empty_certifications()}
                getDescription={(certification) => certification.issuer}
                getMetadata={(certification) =>
                  formatCvDateRange(certification, m.cv_no_expiration())
                }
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
                      if (saved !== false) onDone();
                    }}
                  />
                )}
              />
            </PanelBody>
          </section>
        ))
        .with("skills", () => (
          <section aria-label={m.dashboard_skills()}>
            <PanelTitle>{m.dashboard_skills()}</PanelTitle>
            <PanelBody>
              <ListSectionEditor
                addLabel={m.dashboard_add_skill_group()}
                deleteLabel={m.dashboard_delete()}
                editLabel={m.dashboard_edit()}
                emptyLabel={m.cv_empty_skills()}
                getDescription={(group) => group.skills.join(", ")}
                getTitle={(group) => group.name}
                items={skillGroups}
                onReorder={actions.reorderSkillGroups ?? (() => undefined)}
                onRequestDelete={actions.deleteSkillGroup ?? (() => undefined)}
                renderEditor={({ inDialog, item, mode, onCancel, onDone }) => (
                  <SkillGroupForm
                    initial={item ?? undefined}
                    inDialog={inDialog}
                    key={item?.id ?? "skill-group-new"}
                    mode={mode === "edit" ? "edit" : undefined}
                    onCancel={onCancel}
                    onSave={async (data) => {
                      const saved = item
                        ? await actions.updateSkillGroup?.({ data, id: item.id })
                        : await actions.addSkillGroup?.(data);
                      if (saved !== false) onDone();
                    }}
                    suggestions={skillCandidates}
                  />
                )}
              />
            </PanelBody>
          </section>
        ))
        .with("positions", () => (
          <section aria-label={m.dashboard_experience()}>
            <PanelTitle>{m.dashboard_experience()}</PanelTitle>
            <PanelBody>
              <Box className="space-y-dimension-3">
                <ExperienceTimelineSetting
                  onChange={actions.setExperienceTimelineVisibility}
                  positions={positions.filter((item) => item.showInCv)}
                  visible={profile?.showExperienceTimeline ?? false}
                />
                <ListSectionEditor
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
                        if (saved !== false) {
                          onDone();
                        }
                      }}
                    />
                  )}
                />
              </Box>
            </PanelBody>
          </section>
        ))
        .with("projects", () => (
          <section aria-label={m.dashboard_projects()}>
            <PanelTitle>{m.dashboard_projects()}</PanelTitle>
            <PanelBody>
              <ListSectionEditor
                addLabel={m.dashboard_add_project()}
                deleteLabel={m.dashboard_delete()}
                editLabel={m.dashboard_edit()}
                emptyLabel={m.cv_empty_projects()}
                getDescription={(project) => project.kind || project.url || null}
                getMetadata={(project) =>
                  formatCvDateRange(project, m.cv_present(), {
                    durationLabel: formatCvDuration,
                  })
                }
                getTitle={(project) => project.title}
                items={projects}
                onReorder={actions.reorderProjects}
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
                        ? await actions.updateProject({ data, id: item.id })
                        : await actions.addProject(data);
                      if (saved !== false) {
                        onDone();
                      }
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

function PanelTitle({ children }: { readonly children: ReactNode }) {
  return <h2 className="sr-only">{children}</h2>;
}

function PanelBody({ children }: { readonly children: ReactNode }) {
  return <Box>{children}</Box>;
}

import { Box } from "@working-cv/design-system";
import type { ReactNode } from "react";
import { match } from "ts-pattern";
import type { PositionData, ProfileData, ProjectData } from "~/lib/types";
import { formatCvDateRange } from "~/lib/cv-date";
import { m } from "~/paraglide/messages";
import { DASHBOARD_LAYOUT_PANEL, DASHBOARD_LAYOUT_SECTION } from "./dashboard-layout-measurement";
import type { DashboardSection } from "./dashboard-sections";
import { ListSectionEditor } from "./list-section-editor";
import { PositionForm } from "./position-form";
import { ProfileForm } from "./profile-form";
import { ProfileSettingsForm } from "./profile-settings-form";
import { ProjectForm } from "./project-form";

type ProfilePayload = ProfileData;
type PositionPayload = Omit<PositionData, "id">;
type ProjectPayload = Omit<ProjectData, "id">;
type SaveResult = Promise<boolean | void>;

interface DashboardEditActions {
  readonly addPosition: (data: PositionPayload) => SaveResult;
  readonly addProject: (data: ProjectPayload) => SaveResult;
  readonly deletePosition: (id: string) => void;
  readonly deleteProject: (id: string) => void;
  readonly reorderPositions: (fromIndex: number, toIndex: number) => void;
  readonly reorderProjects: (fromIndex: number, toIndex: number) => void;
  readonly saveProfile: (data: ProfilePayload) => SaveResult;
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
  readonly activeSection: DashboardSection;
  readonly avatarFallback?: string;
  readonly avatarUrl?: string;
  readonly onAvatarChange?: (file: File) => Promise<boolean>;
  readonly onAvatarRemove?: () => Promise<boolean>;
  readonly positions: PositionData[];
  readonly onPublicationChange: (published: boolean) => SaveResult;
  readonly onUsernameChange: (username: string) => SaveResult;
  readonly profile: ProfileData | null;
  readonly published: boolean;
  readonly projects: ProjectData[];
  readonly username: string;
}

export function DashboardEditPanel({
  activeSection,
  actions,
  avatarFallback,
  avatarUrl,
  onAvatarChange,
  onAvatarRemove,
  positions,
  onPublicationChange,
  onUsernameChange,
  profile,
  published,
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
              <ProfileSettingsForm
                onPublicationChange={onPublicationChange}
                onUsernameChange={onUsernameChange}
                published={published}
                username={username}
              />
            </PanelBody>
          </section>
        ))
        .with("positions", () => (
          <section aria-label={m.dashboard_experience()}>
            <PanelTitle>{m.dashboard_experience()}</PanelTitle>
            <PanelBody>
              <ListSectionEditor
                addLabel={m.dashboard_add_position()}
                deleteLabel={m.dashboard_delete()}
                editLabel={m.dashboard_edit()}
                emptyLabel={m.cv_empty_experience()}
                getDescription={(position) =>
                  [position.company, position.location].filter(Boolean).join(" · ")
                }
                getMetadata={(position) => formatCvDateRange(position, m.cv_present())}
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
                getMetadata={(project) => formatCvDateRange(project, m.cv_present())}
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

"use client";

import { Box } from "@working-cv/design-system";
import { useTranslations } from "~/lib/i18n";
import type { ReactNode } from "react";
import { match } from "ts-pattern";
import type { CvSection } from "~/components/cv-view";
import type { PositionData, ProfileData, ProjectData } from "~/lib/types";
import { ListSectionEditor } from "./list-section-editor";
import { PositionForm } from "./position-form";
import { ProfileForm } from "./profile-form";
import { ProjectForm } from "./project-form";

type ProfilePayload = Omit<ProfileData, "positionOrder" | "projectOrder">;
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
  readonly activeSection: CvSection;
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
  positions,
  onPublicationChange,
  onUsernameChange,
  profile,
  published,
  projects,
  username,
}: DashboardEditPanelProps) {
  const t = useTranslations("dashboard");
  const tCv = useTranslations("cv");

  return match(activeSection)
    .with("profile", () => (
      <section aria-label={t("editProfile")}>
        <PanelTitle>{t("editProfile")}</PanelTitle>
        <PanelBody>
          <ProfileForm
            initial={profile}
            onPublicationChange={onPublicationChange}
            onSave={actions.saveProfile}
            onUsernameChange={onUsernameChange}
            published={published}
            username={username}
          />
        </PanelBody>
      </section>
    ))
    .with("positions", () => (
      <section aria-label={t("experience")}>
        <PanelTitle>{t("experience")}</PanelTitle>
        <PanelBody>
          <ListSectionEditor
            addLabel={t("addPosition")}
            deleteLabel={t("delete")}
            editLabel={t("edit")}
            emptyLabel={tCv("emptyExperience")}
            getDescription={(position) => position.company}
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
      <section aria-label={t("projects")}>
        <PanelTitle>{t("projects")}</PanelTitle>
        <PanelBody>
          <ListSectionEditor
            addLabel={t("addProject")}
            deleteLabel={t("delete")}
            editLabel={t("edit")}
            emptyLabel={tCv("emptyProjects")}
            getDescription={(project) =>
              [project.period, project.kind].filter(Boolean).join(" · ") || project.url || null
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
    .exhaustive();
}

function PanelTitle({ children }: { readonly children: ReactNode }) {
  return <h2 className="sr-only">{children}</h2>;
}

function PanelBody({ children }: { readonly children: ReactNode }) {
  return <Box>{children}</Box>;
}

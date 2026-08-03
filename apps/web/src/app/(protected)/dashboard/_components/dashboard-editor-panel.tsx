"use client";

import { Callout } from "@working-cv/design-system";
import { match } from "ts-pattern";
import type { PositionData, ProfileData, ProjectData } from "~/lib/types";
import { m } from "~/paraglide/messages";
import type { EditorPanelState } from "./dashboard-editor-state";
import type { DashboardSection } from "./dashboard-sections";
import { DASHBOARD_SKELETON_PANEL } from "./dashboard-layout-measurement";
import { DashboardEditPanel } from "./dashboard-edit-panel";
import { DashboardPanelSkeleton } from "./dashboard-skeleton";

interface DashboardEditorPanelActions {
  readonly addPosition: (data: Omit<PositionData, "id">) => Promise<boolean | void>;
  readonly addProject: (data: Omit<ProjectData, "id">) => Promise<boolean | void>;
  readonly deletePosition: (id: string) => void;
  readonly deleteProject: (id: string) => void;
  readonly reorderPositions: (fromIndex: number, toIndex: number) => void;
  readonly reorderProjects: (fromIndex: number, toIndex: number) => void;
  readonly saveProfile: (
    data: Omit<ProfileData, "positionOrder" | "projectOrder">,
  ) => Promise<boolean | void>;
  readonly updatePosition: (args: {
    readonly data: Omit<PositionData, "id">;
    readonly id: string;
  }) => Promise<boolean | void>;
  readonly updateProject: (args: {
    readonly data: Omit<ProjectData, "id">;
    readonly id: string;
  }) => Promise<boolean | void>;
}

interface DashboardEditorPanelProps {
  readonly actions: DashboardEditorPanelActions;
  readonly activeSection: DashboardSection;
  readonly fetchError: string | null;
  readonly onPublicationChange: (published: boolean) => Promise<boolean | void>;
  readonly onUsernameChange: (username: string) => Promise<boolean>;
  readonly panelState: EditorPanelState;
  readonly positions: PositionData[];
  readonly profile: ProfileData | null;
  readonly published: boolean;
  readonly projects: ProjectData[];
  readonly username: string;
}

export function DashboardEditorPanel({
  actions,
  activeSection,
  fetchError,
  onPublicationChange,
  onUsernameChange,
  panelState,
  positions,
  profile,
  published,
  projects,
  username,
}: DashboardEditorPanelProps) {
  return match(panelState)
    .with({ kind: "loading" }, ({ section }) => (
      <>
        <output aria-busy="true" aria-label={m.dashboard_loading()} className="sr-only">
          {m.dashboard_loading()}
        </output>
        <div {...{ [DASHBOARD_SKELETON_PANEL]: "" }}>
          <DashboardPanelSkeleton
            activeSection={section}
            linkCount={profile?.links?.length ?? 0}
            listItemCount={
              section === "positions"
                ? positions.length
                : section === "projects"
                  ? projects.length
                  : 0
            }
          />
        </div>
      </>
    ))
    .with({ kind: "ready" }, () => (
      <>
        {fetchError ? (
          <Callout className="rounded-none border-x-0 border-t-0" tone="critical">
            {fetchError}
          </Callout>
        ) : null}
        <DashboardEditPanel
          actions={actions}
          activeSection={activeSection}
          onPublicationChange={onPublicationChange}
          onUsernameChange={onUsernameChange}
          positions={positions}
          profile={profile}
          published={published}
          projects={projects}
          username={username}
        />
      </>
    ))
    .exhaustive();
}

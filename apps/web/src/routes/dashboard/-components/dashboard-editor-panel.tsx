import { Callout } from "@working-cv/design-system";
import type { PositionData, ProfileData, ProjectData } from "~/lib/types";
import type { DashboardSection } from "./dashboard-sections";
import { DashboardEditPanel } from "./dashboard-edit-panel";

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
  positions,
  profile,
  published,
  projects,
  username,
}: DashboardEditorPanelProps) {
  return (
    <div className="flex flex-col gap-dimension-3">
      {fetchError ? (
        <Callout
          className="border border-stroke-critical"
          data-dashboard-fetch-error=""
          tone="critical"
        >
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
    </div>
  );
}

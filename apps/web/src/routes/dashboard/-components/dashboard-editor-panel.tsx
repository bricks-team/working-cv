import { Callout, VStack } from "@working-cv/design-system";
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
import type { DashboardEditorSection } from "./dashboard-sections";
import { DashboardEditPanel } from "./dashboard-edit-panel";
import type { CvVisibility } from "./profile-settings-form";

interface DashboardEditorPanelActions {
  readonly addCertification?: (data: Omit<CertificationData, "id">) => Promise<boolean | void>;
  readonly addEducation?: (data: Omit<EducationData, "id">) => Promise<boolean | void>;
  readonly addPosition: (data: Omit<PositionData, "id">) => Promise<boolean | void>;
  readonly addProject: (data: Omit<ProjectData, "id">) => Promise<boolean | void>;
  readonly importProfileData?: (data: ProfileImportData) => Promise<boolean | void>;
  readonly addSkillGroup?: (data: Omit<SkillGroupData, "id">) => Promise<boolean | void>;
  readonly deleteCertification?: (id: string) => void;
  readonly deleteSkillGroup?: (id: string) => void;
  readonly deleteEducation?: (id: string) => void;
  readonly deletePosition: (id: string) => void;
  readonly deleteProject: (id: string) => void;
  readonly reorderCertifications?: (fromIndex: number, toIndex: number) => void;
  readonly reorderSkillGroups?: (fromIndex: number, toIndex: number) => void;
  readonly updateSkillGroup?: (args: {
    readonly data: Omit<SkillGroupData, "id">;
    readonly id: string;
  }) => Promise<boolean | void>;
  readonly reorderEducations?: (fromIndex: number, toIndex: number) => void;
  readonly reorderPositions: (fromIndex: number, toIndex: number) => void;
  readonly reorderProjects: (fromIndex: number, toIndex: number) => void;
  readonly saveProfile: (data: ProfileData) => Promise<boolean | void>;
  readonly setExperienceTimelineVisibility: (visible: boolean) => Promise<boolean | void>;
  readonly updateCertification?: (args: {
    readonly data: Omit<CertificationData, "id">;
    readonly id: string;
  }) => Promise<boolean | void>;
  readonly updateEducation?: (args: {
    readonly data: Omit<EducationData, "id">;
    readonly id: string;
  }) => Promise<boolean | void>;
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
  readonly activeSection: DashboardEditorSection;
  readonly avatarFallback?: string;
  readonly avatarUrl?: string;
  readonly certifications?: CertificationData[];
  readonly skillGroups?: SkillGroupData[];
  readonly discoverable?: boolean;
  readonly shareToken?: string | null;
  readonly visibility?: CvVisibility;
  readonly educations?: EducationData[];
  readonly fetchError: string | null;
  readonly onAvatarChange?: (file: File) => Promise<boolean>;
  readonly onAvatarRemove?: () => Promise<boolean>;
  readonly onDeleteAccount?: () => Promise<void>;
  readonly onExportData?: () => Promise<void>;
  readonly onExportPdf?: () => Promise<void>;
  readonly onExportPdfIntent?: () => void;
  readonly onDiscoverabilityChange?: (discoverable: boolean) => Promise<boolean | void>;
  readonly onRotateShareToken?: () => Promise<string | void>;
  readonly onVisibilityChange?: (visibility: CvVisibility) => Promise<boolean | void>;
  readonly onPreferredLocaleChange: (locale: LanguagePreference) => Promise<boolean | void>;
  readonly onUsernameChange: (username: string) => Promise<boolean>;
  readonly positions: PositionData[];
  readonly profile: ProfileData | null;
  readonly preferredLocale: LanguagePreference;
  readonly projects: ProjectData[];
  readonly username: string;
}

export function DashboardEditorPanel({
  actions,
  activeSection,
  avatarFallback,
  avatarUrl,
  certifications,
  skillGroups,
  discoverable = false,
  shareToken = null,
  visibility = "private",
  onRotateShareToken,
  onVisibilityChange,
  educations,
  fetchError,
  onAvatarChange,
  onAvatarRemove,
  onDeleteAccount,
  onExportData,
  onExportPdf,
  onExportPdfIntent,
  onDiscoverabilityChange,
  onPreferredLocaleChange,
  onUsernameChange,
  positions,
  profile,
  preferredLocale,
  projects,
  username,
}: DashboardEditorPanelProps) {
  return (
    <VStack gap="x3">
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
        avatarFallback={avatarFallback}
        avatarUrl={avatarUrl}
        certifications={certifications}
        skillGroups={skillGroups}
        discoverable={discoverable}
        onRotateShareToken={onRotateShareToken}
        onVisibilityChange={onVisibilityChange}
        shareToken={shareToken}
        visibility={visibility}
        educations={educations}
        onAvatarChange={onAvatarChange}
        onAvatarRemove={onAvatarRemove}
        onDeleteAccount={onDeleteAccount}
        onExportData={onExportData}
        onExportPdf={onExportPdf}
        onExportPdfIntent={onExportPdfIntent}
        onDiscoverabilityChange={onDiscoverabilityChange}
        onPreferredLocaleChange={onPreferredLocaleChange}
        onUsernameChange={onUsernameChange}
        positions={positions}
        profile={profile}
        preferredLocale={preferredLocale}
        projects={projects}
        username={username}
      />
    </VStack>
  );
}

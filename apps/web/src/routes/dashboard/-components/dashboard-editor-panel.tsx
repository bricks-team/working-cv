import type { CvSaveResult } from "~/hooks/use-cv-mutations";
import { Callout, VStack } from "@working-cv/design-system";
import type {
  CertificationData,
  EducationData,
  PositionData,
  ProfileData,
  ProjectData,
} from "~/lib/types";
import type { ProfileImportData } from "~/lib/profile-import";
import type { LanguagePreference } from "~/lib/i18n/language-preference";
import type { DashboardEditorSection } from "./dashboard-sections";
import { DashboardEditPanel } from "./dashboard-edit-panel";
import type { CvVisibility } from "./profile-settings-copy";
import type { CvAppearance } from "~/lib/cv-appearance";

interface DashboardEditorPanelActions {
  readonly addCertification?: (data: Omit<CertificationData, "id">) => Promise<CvSaveResult>;
  readonly addEducation?: (data: Omit<EducationData, "id">) => Promise<CvSaveResult>;
  readonly addPosition: (data: Omit<PositionData, "id">) => Promise<CvSaveResult>;
  readonly addProject: (data: Omit<ProjectData, "id">) => Promise<CvSaveResult>;
  readonly importProfileData?: (data: ProfileImportData) => Promise<CvSaveResult>;
  readonly deleteCertification?: (id: string) => void;
  readonly deleteEducation?: (id: string) => void;
  readonly deletePosition: (id: string) => void;
  readonly deleteProject: (id: string) => void;
  readonly reorderCertifications?: (fromIndex: number, toIndex: number) => Promise<boolean> | void;
  readonly reorderEducations?: (fromIndex: number, toIndex: number) => Promise<boolean> | void;
  readonly reorderPositions: (fromIndex: number, toIndex: number) => Promise<boolean> | void;
  readonly reorderProjects: (fromIndex: number, toIndex: number) => Promise<boolean> | void;
  readonly saveProfile: (data: ProfileData) => Promise<CvSaveResult>;
  readonly setExperienceTimelineVisibility: (visible: boolean) => Promise<CvSaveResult>;
  readonly setAppearance?: (appearance: CvAppearance) => Promise<CvSaveResult>;
  readonly updateCertification?: (args: {
    readonly data: Omit<CertificationData, "id">;
    readonly id: string;
  }) => Promise<CvSaveResult>;
  readonly updateEducation?: (args: {
    readonly data: Omit<EducationData, "id">;
    readonly id: string;
  }) => Promise<CvSaveResult>;
  readonly updatePosition: (args: {
    readonly data: Omit<PositionData, "id">;
    readonly id: string;
  }) => Promise<CvSaveResult>;
  readonly updateProject: (args: {
    readonly data: Omit<ProjectData, "id">;
    readonly id: string;
  }) => Promise<CvSaveResult>;
}

interface DashboardEditorPanelProps {
  readonly actions: DashboardEditorPanelActions;
  readonly activeSection: DashboardEditorSection;
  readonly appearance?: CvAppearance;
  readonly avatarFallback?: string;
  readonly avatarUrl?: string;
  readonly certifications?: CertificationData[];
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
  appearance,
  avatarFallback,
  avatarUrl,
  certifications,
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
        fetchError={fetchError}
        activeSection={activeSection}
        appearance={appearance}
        avatarFallback={avatarFallback}
        avatarUrl={avatarUrl}
        certifications={certifications}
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

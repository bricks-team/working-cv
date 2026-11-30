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
import type { ComponentProps } from "react";
import { Callout, VStack } from "@working-cv/design-system";
import type { LanguagePreference } from "~/lib/i18n/language-preference";
import type { DashboardEditorSection } from "./dashboard-sections";
import { DashboardEditPanel } from "./dashboard-edit-panel";
import type { CvVisibility } from "./profile-settings-copy";

interface DashboardEditorPanelProps {
  readonly actions: ComponentProps<typeof DashboardEditPanel>["actions"];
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
  readonly positions: CvPosition[];
  readonly profile: CvProfile | null;
  readonly preferredLocale: LanguagePreference;
  readonly projects: CvProject[];
  readonly username: string;
}

export function DashboardEditorPanel({
  actions,
  activeSection,
  sectionLayout,
  appearance,
  avatarFallback,
  avatarUrl,
  certifications,
  papers,
  awards,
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
        sectionLayout={sectionLayout}
        appearance={appearance}
        avatarFallback={avatarFallback}
        avatarUrl={avatarUrl}
        certifications={certifications}
        papers={papers}
        awards={awards}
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

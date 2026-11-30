import { useNavigate, useSearch } from "@tanstack/react-router";
import type { CvAppearance } from "@working-cv/cv-document";
import {
  Box,
  Button,
  Callout,
  ChipTab,
  Field,
  Flex,
  Select,
  Switch,
  TextField,
  VStack,
} from "@working-cv/design-system";
import { SelectorIcon } from "@working-cv/icon";
import { lazy, Suspense, useCallback, useState, type ReactNode } from "react";
import { m } from "~/paraglide/messages";
import { useCopyText } from "~/hooks/use-copy-text";
import type { ProfileImportData } from "~/lib/profile-import";
import { GitHubProjectImport } from "./github-project-import";
import { ResumeFileImport } from "./resume-file-import";
import { isLanguagePreference, type LanguagePreference } from "~/lib/i18n/language-preference";
import { defaultCvAppearance } from "~/lib/cv-appearance";
import { ThemeSettings } from "./theme-settings";
import { resolveSettingsTab, SettingsTabList } from "./settings-tabs";
import {
  cvVisibilities,
  exploreVisibilityDescription,
  languageLabel,
  languageOptions,
  publicUrlDescription,
  visibilityDescription,
  visibilityLabel,
  type CvVisibility,
} from "./profile-settings-copy";

const AccountDeletionDialog = lazy(async () => ({
  default: (await import("./account-deletion-dialog")).AccountDeletionDialog,
}));

function shareOrigin(): string {
  return typeof window === "undefined" ? "" : window.location.origin;
}

function SettingsSection({ children, title }: { children: ReactNode; title: string }) {
  return (
    <Box as="section">
      <h3 className="px-dimension-1 pb-dimension-2 font-medium text-label text-foreground-neutral">
        {title}
      </h3>
      <Box className="overflow-hidden rounded-container border border-border bg-background-layer-elevated">
        <VStack className="p-dimension-5" gap="x5">
          {children}
        </VStack>
      </Box>
    </Box>
  );
}

function SettingsRow({
  children,
  description,
  descriptionId,
  title,
}: {
  children: ReactNode;
  description: string;
  descriptionId?: string;
  title: string;
}) {
  return (
    <Flex align="center" data-dashboard-settings-row="" gap="x3" justify="between" wrap="wrap">
      <Box className="min-w-0 flex-1 basis-48">
        <p className="text-label font-medium">{title}</p>
        <p className="mt-dimension-1 text-body-small text-foreground-muted" id={descriptionId}>
          {description}
        </p>
      </Box>
      {children}
    </Flex>
  );
}

function SectionDivider() {
  return <Box className="border-border border-t" />;
}

interface ProfileSettingsFormProps {
  readonly idPrefix?: string;
  readonly layoutEditor: ReactNode;
  readonly previewName?: string;
  readonly previewHeadline?: string;
  readonly discoverable?: boolean;
  readonly onDeleteAccount?: () => Promise<void>;
  readonly onDiscoverabilityChange?: (discoverable: boolean) => Promise<boolean | void>;
  readonly onExportData?: () => Promise<void>;
  readonly onExportPdf?: () => Promise<void>;
  readonly onExportPdfIntent?: () => void;
  readonly onImportProfileData?: (data: ProfileImportData) => Promise<boolean | void>;
  readonly onPreferredLocaleChange?: (locale: LanguagePreference) => Promise<boolean | void>;
  readonly onRotateShareToken?: () => Promise<string | void>;
  readonly appearance?: CvAppearance;
  readonly onAppearanceChange?: (appearance: CvAppearance) => Promise<boolean | void>;
  readonly onUsernameChange?: (username: string) => Promise<boolean | void>;
  readonly onVisibilityChange?: (visibility: CvVisibility) => Promise<boolean | void>;
  readonly preferredLocale?: LanguagePreference;
  readonly shareToken?: string | null;
  readonly username?: string;
  readonly visibility?: CvVisibility;
}

export function ProfileSettingsForm({
  idPrefix = "",
  layoutEditor,
  previewName,
  previewHeadline,
  discoverable = false,
  onDeleteAccount,
  onDiscoverabilityChange,
  onExportData,
  onExportPdf,
  onExportPdfIntent,
  onImportProfileData,
  onPreferredLocaleChange,
  onRotateShareToken,
  onAppearanceChange,
  onUsernameChange,
  onVisibilityChange,
  preferredLocale: initialPreferredLocale = "auto",
  shareToken = null,
  appearance: initialAppearance = defaultCvAppearance,
  username: initialUsername = "",
  visibility: initialVisibility = "private",
}: ProfileSettingsFormProps) {
  const tab = useSearch({
    from: "/_workspace/dashboard",
    select: (search) => resolveSettingsTab(search.tab),
  });
  const navigate = useNavigate({ from: "/dashboard" });
  const [appearance, setAppearance] = useState(initialAppearance);
  const [changingAppearance, setChangingAppearance] = useState(false);
  const [changingUsername, setChangingUsername] = useState(false);
  const [changingVisibility, setChangingVisibility] = useState(false);
  const [changingDiscoverability, setChangingDiscoverability] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [deletionOpen, setDeletionOpen] = useState(false);
  const [deletionReady, setDeletionReady] = useState(false);
  const [visibility, setVisibility] = useState(initialVisibility);
  const [preferredLocale, setPreferredLocale] = useState(initialPreferredLocale);
  const [changingPreferredLocale, setChangingPreferredLocale] = useState(false);
  const [isDiscoverable, setIsDiscoverable] = useState(discoverable);
  const [rotatingShareToken, setRotatingShareToken] = useState(false);
  const [username, setUsername] = useState(initialUsername);
  const published = visibility !== "private";
  const shareLink = published && shareToken ? `${shareOrigin()}/s/${shareToken}` : "";
  const {
    copy: copyShareLink,
    copied: shareLinkCopied,
    copying: copyingShareLink,
    failed: copyFailed,
  } = useCopyText(shareLink);
  const selectedLanguageLabel = languageLabel(preferredLocale);

  const updateAppearance = useCallback(
    async (nextAppearance: CvAppearance) => {
      if (!onAppearanceChange) return;
      const previousAppearance = appearance;
      setAppearance(nextAppearance);
      setChangingAppearance(true);
      try {
        const updated = await onAppearanceChange(nextAppearance);
        if (updated === false) setAppearance(previousAppearance);
      } catch {
        setAppearance(previousAppearance);
      } finally {
        setChangingAppearance(false);
      }
    },
    [appearance, onAppearanceChange],
  );

  const updateUsername = useCallback(async () => {
    if (!onUsernameChange) return;
    setChangingUsername(true);
    try {
      const updated = await onUsernameChange(username);
      if (updated === false) {
        setUsername(initialUsername);
      }
    } finally {
      setChangingUsername(false);
    }
  }, [initialUsername, onUsernameChange, username]);

  const updateVisibility = useCallback(
    async (next: string | null) => {
      if (!onVisibilityChange || !next || !cvVisibilities.includes(next as CvVisibility)) return;
      const nextVisibility = next as CvVisibility;
      const previousVisibility = visibility;
      setChangingVisibility(true);
      setVisibility(nextVisibility);
      try {
        const updated = await onVisibilityChange(nextVisibility);
        if (updated === false) {
          setVisibility(previousVisibility);
          return;
        }
        if (nextVisibility !== "public") setIsDiscoverable(false);
      } catch {
        setVisibility(previousVisibility);
      } finally {
        setChangingVisibility(false);
      }
    },
    [onVisibilityChange, visibility],
  );

  const updateDiscoverability = useCallback(
    async (nextDiscoverable: boolean) => {
      if (!onDiscoverabilityChange) return;
      const previousDiscoverable = isDiscoverable;
      setChangingDiscoverability(true);
      setIsDiscoverable(nextDiscoverable);
      try {
        const updated = await onDiscoverabilityChange(nextDiscoverable);
        if (updated === false) setIsDiscoverable(previousDiscoverable);
      } catch {
        setIsDiscoverable(previousDiscoverable);
      } finally {
        setChangingDiscoverability(false);
      }
    },
    [isDiscoverable, onDiscoverabilityChange],
  );

  const rotateShareToken = useCallback(async () => {
    if (!onRotateShareToken) return;
    setRotatingShareToken(true);
    try {
      await onRotateShareToken();
    } finally {
      setRotatingShareToken(false);
    }
  }, [onRotateShareToken]);

  const exportPdf = useCallback(async () => {
    if (!onExportPdf) return;
    setExportingPdf(true);
    try {
      await onExportPdf();
    } finally {
      setExportingPdf(false);
    }
  }, [onExportPdf]);

  const exportData = useCallback(async () => {
    if (!onExportData) return;
    setExportingData(true);
    try {
      await onExportData();
    } finally {
      setExportingData(false);
    }
  }, [onExportData]);

  const updatePreferredLocale = useCallback(
    async (nextPreference: string | null) => {
      if (!onPreferredLocaleChange || !nextPreference || !isLanguagePreference(nextPreference)) {
        return;
      }
      const previousPreference = preferredLocale;
      setPreferredLocale(nextPreference);
      setChangingPreferredLocale(true);
      try {
        const updated = await onPreferredLocaleChange(nextPreference);
        if (updated === false) setPreferredLocale(previousPreference);
      } catch {
        setPreferredLocale(previousPreference);
      } finally {
        setChangingPreferredLocale(false);
      }
    },
    [onPreferredLocaleChange, preferredLocale],
  );

  return (
    <Box>
      <ChipTab.Root
        value={tab}
        onValueChange={(value) =>
          void navigate({
            search: { section: "settings", tab: resolveSettingsTab(value) },
            resetScroll: false,
          })
        }
        size="large"
      >
        <SettingsTabList />
        <ChipTab.Panel value="layout">{layoutEditor}</ChipTab.Panel>
        <ChipTab.Panel value="theme">
          <SettingsSection title={m.profile_form_theme_settings()}>
            <ThemeSettings
              appearance={appearance}
              name={previewName}
              headline={previewHeadline}
              disabled={!onAppearanceChange || changingAppearance}
              onChange={(nextAppearance) => void updateAppearance(nextAppearance)}
            />
          </SettingsSection>
        </ChipTab.Panel>
        <ChipTab.Panel value="visibility">
          <SettingsSection title={m.profile_form_section_publishing()}>
            <Field.Root controlId={`${idPrefix}username`} data-dashboard-settings-row="">
              <Field.Label>{m.profile_form_username()}</Field.Label>
              <Flex className="flex-col items-stretch sm:flex-row sm:items-center" gap="x2">
                <TextField
                  onChange={(event) => setUsername(event.target.value)}
                  stretch
                  value={username}
                />
                <Button
                  disabled={!onUsernameChange || changingUsername || username === initialUsername}
                  loading={changingUsername}
                  onClick={() => void updateUsername()}
                  type="button"
                  variant="outline"
                >
                  {m.profile_form_save_username()}
                </Button>
              </Flex>
              <Field.Footer>
                <Field.Description>
                  {publicUrlDescription(username || "username", visibility)}
                </Field.Description>
              </Field.Footer>
            </Field.Root>
            <SectionDivider />
            <SettingsRow
              description={visibilityDescription(visibility)}
              descriptionId={`${idPrefix}cv-visibility-description`}
              title={m.profile_form_visibility()}
            >
              <Select.Root
                disabled={!onVisibilityChange || changingVisibility}
                onValueChange={(value) =>
                  void updateVisibility(typeof value === "string" ? value : null)
                }
                value={visibility}
              >
                <Select.Trigger
                  aria-describedby={`${idPrefix}cv-visibility-description`}
                  aria-label={m.profile_form_visibility()}
                  render={
                    <Button
                      suffix={<SelectorIcon />}
                      type="button"
                      variant="outline"
                      weight="regular"
                    />
                  }
                >
                  <Select.Value>{visibilityLabel(visibility)}</Select.Value>
                </Select.Trigger>
                <Select.Portal>
                  <Select.Positioner align="end">
                    <Select.Popup>
                      <Select.List>
                        {cvVisibilities.map((value) => (
                          <Select.Item key={value} value={value}>
                            {visibilityLabel(value)}
                          </Select.Item>
                        ))}
                      </Select.List>
                    </Select.Popup>
                  </Select.Positioner>
                </Select.Portal>
              </Select.Root>
            </SettingsRow>
            <SectionDivider />
            <Box className="min-w-0" data-dashboard-settings-row="">
              <p className="text-label font-medium">{m.profile_form_share_link()}</p>
              <p className="mt-dimension-1 text-body-small text-foreground-muted">
                {m.profile_form_share_link_description()}
              </p>
            </Box>
            <Flex
              className="-mt-dimension-2 flex-col items-stretch sm:flex-row sm:items-center"
              data-dashboard-settings-row=""
              gap="x2"
            >
              <TextField
                aria-label={m.profile_form_share_link()}
                readOnly
                stretch
                value={shareLink || m.profile_form_share_link_unavailable()}
              />
              <Button
                disabled={!shareLink}
                loading={copyingShareLink}
                onClick={() => void copyShareLink()}
                type="button"
                variant="outline"
              >
                <span aria-live="polite">
                  {shareLinkCopied
                    ? m.profile_form_share_link_copied()
                    : m.profile_form_share_link_copy()}
                </span>
              </Button>
              <Button
                disabled={!onRotateShareToken || rotatingShareToken || !published}
                loading={rotatingShareToken}
                onClick={() => void rotateShareToken()}
                type="button"
                variant="outline"
              >
                {m.profile_form_share_link_rotate()}
              </Button>
            </Flex>
            {copyFailed ? (
              <Callout className="mt-dimension-3" tone="critical">
                {m.clipboard_copy_failed()}
              </Callout>
            ) : null}
            <SectionDivider />
            <SettingsRow
              description={exploreVisibilityDescription(visibility)}
              descriptionId={`${idPrefix}explore-visibility-description`}
              title={m.profile_form_explore_visibility()}
            >
              <Switch
                aria-describedby={`${idPrefix}explore-visibility-description`}
                aria-label={m.profile_form_explore_visibility()}
                checked={isDiscoverable}
                disabled={
                  changingDiscoverability ||
                  changingVisibility ||
                  visibility !== "public" ||
                  !onDiscoverabilityChange
                }
                onCheckedChange={(checked) => void updateDiscoverability(checked)}
              />
            </SettingsRow>
          </SettingsSection>
        </ChipTab.Panel>
        <ChipTab.Panel value="data">
          <VStack gap="x6">
            <SettingsSection title={m.profile_form_section_import()}>
              <ResumeFileImport onImport={onImportProfileData} />
              <SectionDivider />
              <GitHubProjectImport onImport={onImportProfileData} />
            </SettingsSection>

            <SettingsSection title={m.profile_form_section_export()}>
              <SettingsRow
                description={m.profile_form_export_pdf_description()}
                title={m.profile_form_export_pdf()}
              >
                <Button
                  disabled={!onExportPdf || exportingPdf}
                  loading={exportingPdf}
                  onClick={() => void exportPdf()}
                  onFocus={onExportPdfIntent}
                  onPointerDown={onExportPdfIntent}
                  onPointerEnter={onExportPdfIntent}
                  type="button"
                  variant="outline"
                >
                  {m.profile_form_export_pdf_action()}
                </Button>
              </SettingsRow>
              <SectionDivider />
              <SettingsRow
                description={m.profile_form_export_data_description()}
                title={m.profile_form_export_data()}
              >
                <Button
                  disabled={!onExportData || exportingData}
                  loading={exportingData}
                  onClick={() => void exportData()}
                  type="button"
                  variant="outline"
                >
                  {m.profile_form_export_data_action()}
                </Button>
              </SettingsRow>
            </SettingsSection>
          </VStack>
        </ChipTab.Panel>
        <ChipTab.Panel value="account">
          <VStack gap="x6">
            <SettingsSection title={m.profile_form_section_preferences()}>
              <SettingsRow
                description={m.profile_form_language_description()}
                descriptionId={`${idPrefix}language-preference-description`}
                title={m.profile_form_language()}
              >
                <Select.Root
                  disabled={!onPreferredLocaleChange || changingPreferredLocale}
                  onValueChange={(value) =>
                    void updatePreferredLocale(typeof value === "string" ? value : null)
                  }
                  value={preferredLocale}
                >
                  <Select.Trigger
                    aria-describedby={`${idPrefix}language-preference-description`}
                    aria-label={m.profile_form_language()}
                    render={
                      <Button
                        suffix={<SelectorIcon />}
                        type="button"
                        variant="outline"
                        weight="regular"
                      />
                    }
                  >
                    <Select.Value>{selectedLanguageLabel}</Select.Value>
                  </Select.Trigger>
                  <Select.Portal>
                    <Select.Positioner align="end">
                      <Select.Popup>
                        <Select.List>
                          {languageOptions.map(([value]) => (
                            <Select.Item key={value} value={value}>
                              {languageLabel(value)}
                            </Select.Item>
                          ))}
                        </Select.List>
                      </Select.Popup>
                    </Select.Positioner>
                  </Select.Portal>
                </Select.Root>
              </SettingsRow>
            </SettingsSection>

            <SettingsSection title={m.profile_form_section_account()}>
              <SettingsRow
                description={m.profile_form_delete_account_description()}
                descriptionId={`${idPrefix}delete-account-description`}
                title={m.profile_form_delete_account()}
              >
                <Button
                  aria-describedby={`${idPrefix}delete-account-description`}
                  disabled={!onDeleteAccount}
                  onClick={() => {
                    setDeletionReady(true);
                    setDeletionOpen(true);
                  }}
                  onFocus={() => setDeletionReady(true)}
                  onPointerEnter={() => setDeletionReady(true)}
                  type="button"
                  variant="critical"
                >
                  {m.profile_form_delete_account_action()}
                </Button>
              </SettingsRow>
            </SettingsSection>
          </VStack>
        </ChipTab.Panel>
      </ChipTab.Root>
      {deletionReady ? (
        <Suspense fallback={null}>
          <AccountDeletionDialog
            onConfirm={async () => {
              await onDeleteAccount?.();
            }}
            onOpenChange={setDeletionOpen}
            open={deletionOpen}
            username={initialUsername}
          />
        </Suspense>
      ) : null}
    </Box>
  );
}

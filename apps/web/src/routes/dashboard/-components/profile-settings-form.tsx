import { Link, useNavigate, useSearch } from "@tanstack/react-router";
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

function usePendingSetting<T>(saved: T, onChange?: (next: T) => Promise<boolean | void>) {
  const [pending, setPending] = useState<T | null>(null);
  async function change(next: T) {
    if (!onChange) return;
    setPending(next);
    try {
      return await onChange(next);
    } catch {
      return false;
    } finally {
      setPending(null);
    }
  }
  return { change, changing: pending !== null, value: pending ?? saved };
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
  const { resume, tab } = useSearch({ from: "/_workspace/dashboard" });
  const navigate = useNavigate({ from: "/dashboard" });
  const appearance = usePendingSetting(initialAppearance, onAppearanceChange);
  const visibility = usePendingSetting(initialVisibility, onVisibilityChange);
  const preferredLocale = usePendingSetting(initialPreferredLocale, onPreferredLocaleChange);
  const discoverability = usePendingSetting(discoverable, onDiscoverabilityChange);
  const [changingUsername, setChangingUsername] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [deletionDialog, setDeletionDialog] = useState<"unloaded" | "closed" | "open">("unloaded");
  const [rotatingShareToken, setRotatingShareToken] = useState(false);
  const [usernameDraft, setUsernameDraft] = useState<string | null>(null);
  const username = usernameDraft ?? initialUsername;
  const published = visibility.value !== "private";
  const shareLink = published && shareToken ? `${shareOrigin()}/s/${shareToken}` : "";
  const {
    copy: copyShareLink,
    copied: shareLinkCopied,
    copying: copyingShareLink,
    failed: copyFailed,
  } = useCopyText(shareLink);
  const prepareDeletionDialog = () =>
    setDeletionDialog((current) => (current === "unloaded" ? "closed" : current));

  const updateUsername = useCallback(async () => {
    if (!onUsernameChange) return;
    setChangingUsername(true);
    try {
      await onUsernameChange(username);
      setUsernameDraft((current) => (current === username ? null : current));
    } finally {
      setChangingUsername(false);
    }
  }, [onUsernameChange, username]);

  const rotateShareToken = useCallback(async () => {
    if (!onRotateShareToken) return;
    setRotatingShareToken(true);
    try {
      await onRotateShareToken();
    } finally {
      setRotatingShareToken(false);
    }
  }, [onRotateShareToken]);

  const exportData = useCallback(async () => {
    if (!onExportData) return;
    setExportingData(true);
    try {
      await onExportData();
    } finally {
      setExportingData(false);
    }
  }, [onExportData]);

  return (
    <Box>
      <ChipTab.Root
        value={resolveSettingsTab(tab)}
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
              appearance={appearance.value}
              name={previewName}
              headline={previewHeadline}
              disabled={!onAppearanceChange || appearance.changing}
              onChange={(nextAppearance) => void appearance.change(nextAppearance)}
            />
          </SettingsSection>
        </ChipTab.Panel>
        <ChipTab.Panel value="visibility">
          {resume ? (
            <SettingsSection title={m.profile_form_section_publishing()}>
              <p>{m.workspace_resume_private()}</p>
              <Button.Link
                render={
                  <Link
                    to="/dashboard"
                    search={{ section: "settings", tab: "visibility", resume: undefined }}
                  />
                }
                variant="outline"
              >
                {m.workspace_resume_open_default()}
              </Button.Link>
            </SettingsSection>
          ) : (
            <SettingsSection title={m.profile_form_section_publishing()}>
              <Field.Root controlId={`${idPrefix}username`} data-dashboard-settings-row="">
                <Field.Label>{m.profile_form_username()}</Field.Label>
                <Flex className="flex-col items-stretch sm:flex-row sm:items-center" gap="x2">
                  <TextField
                    onChange={(event) => setUsernameDraft(event.target.value)}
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
                    {publicUrlDescription(username || "username", visibility.value)}
                  </Field.Description>
                </Field.Footer>
              </Field.Root>
              <SectionDivider />
              <SettingsRow
                description={visibilityDescription(visibility.value)}
                descriptionId={`${idPrefix}cv-visibility-description`}
                title={m.profile_form_visibility()}
              >
                <Select.Root
                  disabled={!onVisibilityChange || visibility.changing}
                  onValueChange={(value) => {
                    const next = cvVisibilities.find((candidate) => candidate === value);
                    if (next) void visibility.change(next);
                  }}
                  value={visibility.value}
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
                    <Select.Value>{visibilityLabel(visibility.value)}</Select.Value>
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
                description={exploreVisibilityDescription(visibility.value)}
                descriptionId={`${idPrefix}explore-visibility-description`}
                title={m.profile_form_explore_visibility()}
              >
                <Switch
                  aria-describedby={`${idPrefix}explore-visibility-description`}
                  aria-label={m.profile_form_explore_visibility()}
                  checked={discoverability.value}
                  disabled={
                    discoverability.changing ||
                    visibility.changing ||
                    visibility.value !== "public" ||
                    !onDiscoverabilityChange
                  }
                  onCheckedChange={(checked) => void discoverability.change(checked)}
                />
              </SettingsRow>
            </SettingsSection>
          )}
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
                  disabled={!onExportPdf}
                  onClick={() => void onExportPdf?.()}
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
                  disabled={!onPreferredLocaleChange || preferredLocale.changing}
                  onValueChange={(value) => {
                    if (typeof value === "string" && isLanguagePreference(value)) {
                      void preferredLocale.change(value);
                    }
                  }}
                  value={preferredLocale.value}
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
                    <Select.Value>{languageLabel(preferredLocale.value)}</Select.Value>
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
                  onClick={() => setDeletionDialog("open")}
                  onFocus={prepareDeletionDialog}
                  onPointerEnter={prepareDeletionDialog}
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
      {deletionDialog !== "unloaded" ? (
        <Suspense fallback={null}>
          <AccountDeletionDialog
            onConfirm={async () => {
              await onDeleteAccount?.();
            }}
            onOpenChange={(open) => setDeletionDialog(open ? "open" : "closed")}
            open={deletionDialog === "open"}
            username={initialUsername}
          />
        </Suspense>
      ) : null}
    </Box>
  );
}

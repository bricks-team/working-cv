import type { CvAppearance } from "@working-cv/cv-document";
import {
  Box,
  Button,
  ChipTab,
  Field,
  Flex,
  HStack,
  RadioGroup,
  Select,
  Switch,
  TextField,
  VStack,
} from "@working-cv/design-system";
import { SelectorIcon } from "@working-cv/icon";
import { lazy, Suspense, useCallback, useState, type ReactNode } from "react";
import { m } from "~/paraglide/messages";
import type { ProfileImportData } from "~/lib/profile-import";
import { GitHubProjectImport } from "./github-project-import";
import { ResumeFileImport } from "./resume-file-import";
import { isLanguagePreference, type LanguagePreference } from "~/lib/i18n/language-preference";
import {
  createCvAppearancePalette,
  cvAppearancePresets,
  defaultCvAppearance,
  normalizeCvAppearanceColor,
  type CvAppearancePreset,
} from "~/lib/cv-appearance";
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
      <Box className="min-w-0 flex-1">
        <p className="text-label font-medium">{title}</p>
        <p
          className="mt-dimension-1 text-body-small text-foreground-neutral-subtle"
          id={descriptionId}
        >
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

const appearancePresets = Object.entries(cvAppearancePresets) as ReadonlyArray<
  [CvAppearancePreset, (typeof cvAppearancePresets)[CvAppearancePreset]]
>;

function appearancePresetLabel(preset: CvAppearancePreset): string {
  switch (preset) {
    case "white":
      return m.profile_form_theme_preset_white();
    case "sand":
      return m.profile_form_theme_preset_sand();
    case "mist":
      return m.profile_form_theme_preset_mist();
    case "blush":
      return m.profile_form_theme_preset_blush();
    case "sage":
      return m.profile_form_theme_preset_sage();
  }
}

function ThemePreview({ appearance }: { readonly appearance: CvAppearance }) {
  const palette = createCvAppearancePalette(appearance.backgroundColor);

  return (
    <figure
      aria-label={m.profile_form_theme_preview()}
      className="h-40 overflow-hidden rounded-container border p-dimension-5"
      style={{
        backgroundColor: appearance.backgroundColor,
        borderColor: palette.borderColor,
      }}
    >
      <figcaption className="sr-only">{m.profile_form_theme_preview()}</figcaption>
      <span
        className="block h-dimension-3 w-2/5 rounded-pill"
        style={{ backgroundColor: palette.primaryTextColor }}
      />
      <span
        className="mt-dimension-5 block h-px w-full"
        style={{ backgroundColor: palette.borderColor }}
      />
      <span
        className="mt-dimension-4 block h-dimension-1 w-4/5 rounded-pill"
        style={{ backgroundColor: palette.secondaryTextColor }}
      />
      <span
        className="mt-dimension-2 block h-dimension-1 w-3/5 rounded-pill opacity-70"
        style={{ backgroundColor: palette.tertiaryTextColor }}
      />
      <span
        className="mt-dimension-5 block h-dimension-5 w-20 rounded-pill"
        style={{ backgroundColor: palette.subtleSurfaceColor }}
      />
    </figure>
  );
}

function ThemeSettings({
  disabled,
  onChange,
  appearance,
}: {
  readonly disabled: boolean;
  readonly onChange: (appearance: CvAppearance) => void;
  readonly appearance: CvAppearance;
}) {
  const selectedPreset = appearancePresets.find(
    ([, color]) => color === appearance.backgroundColor,
  )?.[0];

  return (
    <fieldset disabled={disabled}>
      <legend className="sr-only">{m.profile_form_theme_settings()}</legend>
      <p className="text-body-small text-foreground-neutral-subtle" id="cv-theme-description">
        {m.profile_form_theme_description()}
      </p>
      <div className="mt-dimension-5 grid gap-dimension-6 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.8fr)]">
        <VStack gap="x5">
          <div>
            <p className="mb-dimension-2 text-label font-medium">
              {m.profile_form_theme_presets()}
            </p>
            <RadioGroup.Root
              aria-describedby="cv-theme-description"
              aria-label={m.profile_form_theme_presets()}
              className="grid grid-cols-2 gap-dimension-2"
              onValueChange={(value) =>
                onChange({ backgroundColor: cvAppearancePresets[value as CvAppearancePreset] })
              }
              value={selectedPreset ?? ""}
            >
              {appearancePresets.map(([preset, color]) => (
                <RadioGroup.Item
                  className="min-w-0 rounded-container border border-stroke-neutral bg-background-layer px-dimension-2 py-dimension-2 has-[[data-checked]]:border-border-brand"
                  key={preset}
                  label={
                    <span className="inline-flex min-w-0 items-center gap-dimension-2">
                      <span
                        aria-hidden="true"
                        className="size-dimension-6 shrink-0 rounded-control-small border border-stroke-neutral"
                        style={{ backgroundColor: color }}
                      />
                      <span className="truncate">{appearancePresetLabel(preset)}</span>
                    </span>
                  }
                  value={preset}
                />
              ))}
            </RadioGroup.Root>
          </div>
          <Field.Root controlId="cv-theme-custom-color">
            <Field.Label htmlFor="cv-theme-custom-color">
              {m.profile_form_theme_custom_color()}
            </Field.Label>
            <div className="flex min-h-11 items-center gap-dimension-3 rounded-control border border-stroke-control bg-background-layer px-dimension-3">
              <input
                aria-describedby="cv-theme-custom-color-description"
                className="size-dimension-7 shrink-0 cursor-pointer rounded-control-small border-0 bg-transparent p-0 disabled:cursor-not-allowed"
                id="cv-theme-custom-color"
                onChange={(event) =>
                  onChange({ backgroundColor: normalizeCvAppearanceColor(event.target.value) })
                }
                type="color"
                value={appearance.backgroundColor}
              />
              <span className="font-mono text-body-small text-foreground-neutral">
                {appearance.backgroundColor}
              </span>
            </div>
            <Field.Footer>
              <Field.Description id="cv-theme-custom-color-description">
                {m.profile_form_theme_custom_color_description()}
              </Field.Description>
            </Field.Footer>
          </Field.Root>
        </VStack>
        <ThemePreview appearance={appearance} />
      </div>
    </fieldset>
  );
}

interface ProfileSettingsFormProps {
  readonly idPrefix?: string;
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
  const [shareLinkCopied, setShareLinkCopied] = useState(false);
  const [username, setUsername] = useState(initialUsername);
  const published = visibility !== "private";
  const shareLink = published && shareToken ? `${shareOrigin()}/s/${shareToken}` : "";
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
        // The directory only lists CVs that answer at their public address.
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
      setShareLinkCopied(false);
    } finally {
      setRotatingShareToken(false);
    }
  }, [onRotateShareToken]);

  const copyShareLink = useCallback(async () => {
    if (!shareLink) return;
    await navigator.clipboard.writeText(shareLink);
    setShareLinkCopied(true);
  }, [shareLink]);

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
      <ChipTab.Root defaultValue="profile" size="large">
        <ChipTab.List aria-label={m.profile_form_settings_tabs()} className="mb-dimension-6">
          <ChipTab.Trigger value="profile">{m.profile_form_profile_settings()}</ChipTab.Trigger>
          <ChipTab.Trigger value="theme">{m.profile_form_theme_settings()}</ChipTab.Trigger>
        </ChipTab.List>
        <ChipTab.Panel value="theme">
          <SettingsSection title={m.profile_form_theme_settings()}>
            <ThemeSettings
              appearance={appearance}
              disabled={!onAppearanceChange || changingAppearance}
              onChange={(nextAppearance) => void updateAppearance(nextAppearance)}
            />
          </SettingsSection>
        </ChipTab.Panel>
        <ChipTab.Panel value="profile">
          <VStack gap="x6">
            <SettingsSection title={m.profile_form_section_publishing()}>
              <Field.Root controlId={`${idPrefix}username`} data-dashboard-settings-row="">
                <Field.Label>{m.profile_form_username()}</Field.Label>
                <HStack className="flex-col items-stretch sm:flex-row sm:items-center" gap="x2">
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
                </HStack>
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
                <p className="mt-dimension-1 text-body-small text-foreground-neutral-subtle">
                  {m.profile_form_share_link_description()}
                </p>
              </Box>
              <HStack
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
                  onClick={() => void copyShareLink()}
                  type="button"
                  variant="outline"
                >
                  {shareLinkCopied
                    ? m.profile_form_share_link_copied()
                    : m.profile_form_share_link_copy()}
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
              </HStack>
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

import {
  Box,
  Button,
  Field,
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
  cvVisibilities,
  exploreVisibilityDescription,
  languageLabel,
  languageOptions,
  publicUrlDescription,
  visibilityDescription,
  visibilityLabel,
  type CvVisibility,
} from "./profile-settings-copy";
import {
  cvAppearanceBackgrounds,
  defaultCvAppearance,
  type CvAppearance,
  type CvAppearanceBackground,
  type CvAppearanceDecoration,
} from "~/lib/cv-appearance";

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
    <div
      className="flex flex-wrap items-center justify-between gap-dimension-3 max-sm:flex-col max-sm:items-start"
      data-dashboard-settings-row=""
    >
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
    </div>
  );
}

function SectionDivider() {
  return <Box className="border-border border-t" />;
}

function AppearancePreview({ appearance }: { readonly appearance: CvAppearance }) {
  const theme = cvAppearanceBackgrounds[appearance.background];
  return (
    <figure
      aria-label={m.profile_form_appearance_preview()}
      className="relative h-36 overflow-hidden rounded-container border border-stroke-neutral p-dimension-4"
      style={{ backgroundColor: theme.backgroundColor }}
    >
      <figcaption className="sr-only">{m.profile_form_appearance_preview()}</figcaption>
      {appearance.decoration === "frame" ? (
        <span
          aria-hidden="true"
          className="absolute inset-dimension-2 rounded-control-small border"
          style={{ borderColor: theme.decorationColor }}
        />
      ) : null}
      {appearance.decoration === "dots" ? (
        <span
          aria-hidden="true"
          className="absolute top-dimension-3 end-dimension-3 grid grid-cols-3 gap-dimension-1"
        >
          {Array.from({ length: 9 }, (_, index) => (
            <span
              className="size-dimension-1 rounded-pill"
              key={index}
              style={{ backgroundColor: theme.decorationColor }}
            />
          ))}
        </span>
      ) : null}
      <span className="relative block h-dimension-3 w-2/5 rounded-pill bg-[#242321]" />
      <span
        className="relative mt-dimension-5 block h-px w-full"
        style={{ backgroundColor: theme.decorationColor }}
      />
      <span className="relative mt-dimension-3 block h-dimension-1 w-4/5 rounded-pill bg-[#625f5a] opacity-55" />
      <span className="relative mt-dimension-2 block h-dimension-1 w-3/5 rounded-pill bg-[#625f5a] opacity-35" />
    </figure>
  );
}

function AppearanceSettings({
  appearance,
  disabled,
  onChange,
}: {
  readonly appearance: CvAppearance;
  readonly disabled: boolean;
  readonly onChange: (appearance: CvAppearance) => void;
}) {
  const backgrounds: ReadonlyArray<{ label: string; value: CvAppearanceBackground }> = [
    { label: m.profile_form_export_pdf_background_white(), value: "white" },
    { label: m.profile_form_export_pdf_background_sand(), value: "sand" },
    { label: m.profile_form_export_pdf_background_mist(), value: "mist" },
    { label: m.profile_form_export_pdf_background_blush(), value: "blush" },
    { label: m.profile_form_export_pdf_background_lavender(), value: "lavender" },
  ];
  const decorations: ReadonlyArray<{ label: string; value: CvAppearanceDecoration }> = [
    { label: m.profile_form_export_pdf_decoration_none(), value: "none" },
    { label: m.profile_form_export_pdf_decoration_dots(), value: "dots" },
    { label: m.profile_form_export_pdf_decoration_frame(), value: "frame" },
  ];

  return (
    <fieldset className="min-w-0" disabled={disabled}>
      <legend className="sr-only">{m.profile_form_section_appearance()}</legend>
      <p className="text-body-small text-foreground-neutral-subtle" id="cv-appearance-description">
        {m.profile_form_appearance_description()}
      </p>
      <div className="mt-dimension-4 grid gap-dimension-5 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.8fr)]">
        <VStack gap="x4">
          <div>
            <p className="mb-dimension-1 text-caption font-medium text-foreground-muted">
              {m.profile_form_appearance_background()}
            </p>
            <RadioGroup.Root
              aria-describedby="cv-appearance-description"
              aria-label={m.profile_form_appearance_background()}
              className="grid grid-cols-2 gap-dimension-2"
              onValueChange={(value) =>
                onChange({ ...appearance, background: value as CvAppearanceBackground })
              }
              value={appearance.background}
            >
              {backgrounds.map((option) => (
                <RadioGroup.Item
                  className="min-w-0 rounded-container border border-stroke-neutral bg-background-layer px-dimension-2 py-dimension-2 has-[[data-checked]]:border-border-brand"
                  key={option.value}
                  label={
                    <span className="inline-flex min-w-0 items-center gap-dimension-1-5">
                      <span
                        aria-hidden="true"
                        className="size-dimension-5 shrink-0 rounded-control-small border border-stroke-neutral"
                        style={{
                          backgroundColor: cvAppearanceBackgrounds[option.value].backgroundColor,
                        }}
                      />
                      <span className="truncate">{option.label}</span>
                    </span>
                  }
                  value={option.value}
                />
              ))}
            </RadioGroup.Root>
          </div>
          <div>
            <p className="mb-dimension-1 text-caption font-medium text-foreground-muted">
              {m.profile_form_appearance_decoration()}
            </p>
            <RadioGroup.Root
              aria-label={m.profile_form_appearance_decoration()}
              className="flex-row flex-wrap gap-dimension-2"
              onValueChange={(value) =>
                onChange({ ...appearance, decoration: value as CvAppearanceDecoration })
              }
              value={appearance.decoration}
            >
              {decorations.map((option) => (
                <RadioGroup.Item
                  className="rounded-pill border border-stroke-neutral bg-background-layer px-dimension-3 py-dimension-2 has-[[data-checked]]:border-border-brand"
                  key={option.value}
                  label={option.label}
                  value={option.value}
                />
              ))}
            </RadioGroup.Root>
          </div>
        </VStack>
        <AppearancePreview appearance={appearance} />
      </div>
    </fieldset>
  );
}

interface ProfileSettingsFormProps {
  readonly appearance?: CvAppearance;
  readonly discoverable?: boolean;
  readonly onDeleteAccount?: () => Promise<void>;
  readonly onAppearanceChange?: (appearance: CvAppearance) => Promise<boolean | void>;
  readonly onDiscoverabilityChange?: (discoverable: boolean) => Promise<boolean | void>;
  readonly onExportData?: () => Promise<void>;
  readonly onExportPdf?: () => Promise<void>;
  readonly onExportPdfIntent?: () => void;
  readonly onImportProfileData?: (data: ProfileImportData) => Promise<boolean | void>;
  readonly onPreferredLocaleChange?: (locale: LanguagePreference) => Promise<boolean | void>;
  readonly onRotateShareToken?: () => Promise<string | void>;
  readonly onUsernameChange?: (username: string) => Promise<boolean | void>;
  readonly onVisibilityChange?: (visibility: CvVisibility) => Promise<boolean | void>;
  readonly preferredLocale?: LanguagePreference;
  readonly shareToken?: string | null;
  readonly username?: string;
  readonly visibility?: CvVisibility;
}

export function ProfileSettingsForm({
  appearance: initialAppearance = defaultCvAppearance,
  discoverable = false,
  onDeleteAccount,
  onAppearanceChange,
  onDiscoverabilityChange,
  onExportData,
  onExportPdf,
  onExportPdfIntent,
  onImportProfileData,
  onPreferredLocaleChange,
  onRotateShareToken,
  onUsernameChange,
  onVisibilityChange,
  preferredLocale: initialPreferredLocale = "auto",
  shareToken = null,
  username: initialUsername = "",
  visibility: initialVisibility = "private",
}: ProfileSettingsFormProps) {
  const [changingUsername, setChangingUsername] = useState(false);
  const [appearance, setAppearance] = useState(initialAppearance);
  const [changingAppearance, setChangingAppearance] = useState(false);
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
      <VStack gap="x6">
        <SettingsSection title={m.profile_form_section_appearance()}>
          <AppearanceSettings
            appearance={appearance}
            disabled={!onAppearanceChange || changingAppearance}
            onChange={(nextAppearance) => void updateAppearance(nextAppearance)}
          />
        </SettingsSection>

        <SettingsSection title={m.profile_form_section_publishing()}>
          <Field.Root controlId="username" data-dashboard-settings-row="">
            <Field.Label>{m.profile_form_username()}</Field.Label>
            <div className="flex flex-row gap-dimension-2 max-sm:flex-col max-sm:items-stretch">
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
            </div>
            <Field.Footer>
              <Field.Description>
                {publicUrlDescription(username || "username", visibility)}
              </Field.Description>
            </Field.Footer>
          </Field.Root>
          <SectionDivider />
          <SettingsRow
            description={visibilityDescription(visibility)}
            descriptionId="cv-visibility-description"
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
                aria-describedby="cv-visibility-description"
                aria-label={m.profile_form_visibility()}
                render={
                  <Button
                    className="max-w-full"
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
          <div
            className="-mt-dimension-2 flex flex-row gap-dimension-2 max-sm:flex-col max-sm:items-stretch"
            data-dashboard-settings-row=""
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
          </div>
          <SectionDivider />
          <SettingsRow
            description={exploreVisibilityDescription(visibility)}
            descriptionId="explore-visibility-description"
            title={m.profile_form_explore_visibility()}
          >
            <Switch
              aria-describedby="explore-visibility-description"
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
            descriptionId="language-preference-description"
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
                aria-describedby="language-preference-description"
                aria-label={m.profile_form_language()}
                render={
                  <Button
                    className="max-w-full"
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
            descriptionId="delete-account-description"
            title={m.profile_form_delete_account()}
          >
            <Button
              aria-describedby="delete-account-description"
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

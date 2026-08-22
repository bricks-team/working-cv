import {
  Box,
  Button,
  Field,
  Flex,
  HStack,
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

const AccountDeletionDialog = lazy(async () => ({
  default: (await import("./account-deletion-dialog")).AccountDeletionDialog,
}));

const languageOptions = [
  ["auto", null],
  ["ko", "한국어"],
  ["en", "English"],
  ["ja", "日本語"],
  ["zh-Hans", "简体中文"],
  ["zh-Hant", "繁體中文"],
] as const satisfies ReadonlyArray<readonly [LanguagePreference, string | null]>;

const cvVisibilities = ["private", "unlisted", "public"] as const;
export type CvVisibility = (typeof cvVisibilities)[number];

function shareOrigin(): string {
  return typeof window === "undefined" ? "" : window.location.origin;
}

function visibilityLabel(visibility: CvVisibility): string {
  if (visibility === "public") return m.profile_form_visibility_public();
  if (visibility === "unlisted") return m.profile_form_visibility_unlisted();
  return m.profile_form_visibility_private();
}

function visibilityDescription(visibility: CvVisibility): string {
  if (visibility === "public") return m.profile_form_visibility_public_description();
  if (visibility === "unlisted") return m.profile_form_visibility_unlisted_description();
  return m.profile_form_visibility_private_description();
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
    <Flex align="center" gap="x3" justify="between" wrap="wrap">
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

interface ProfileSettingsFormProps {
  readonly discoverable?: boolean;
  readonly onDeleteAccount?: () => Promise<void>;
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
  discoverable = false,
  onDeleteAccount,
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
  shareToken: initialShareToken = null,
  username: initialUsername = "",
  visibility: initialVisibility = "private",
}: ProfileSettingsFormProps) {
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
  const [shareToken, setShareToken] = useState(initialShareToken);
  const [rotatingShareToken, setRotatingShareToken] = useState(false);
  const [shareLinkCopied, setShareLinkCopied] = useState(false);
  const [username, setUsername] = useState(initialUsername);
  const published = visibility !== "private";
  const shareLink = published && shareToken ? `${shareOrigin()}/s/${shareToken}` : "";
  const selectedLanguageLabel =
    languageOptions.find(([value]) => value === preferredLocale)?.[1] ??
    m.profile_form_language_auto();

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
      const nextToken = await onRotateShareToken();
      if (typeof nextToken === "string") setShareToken(nextToken);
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
        <SettingsSection title={m.profile_form_section_publishing()}>
          <Field.Root controlId="username">
            <Field.Label>{m.profile_form_username()}</Field.Label>
            <HStack gap="x2">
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
                {visibility === "public"
                  ? m.profile_form_public_url({ username: username || "username" })
                  : m.profile_form_public_url_unpublished({ username: username || "username" })}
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
          <Box className="min-w-0">
            <p className="text-label font-medium">{m.profile_form_share_link()}</p>
            <p className="mt-dimension-1 text-body-small text-foreground-neutral-subtle">
              {m.profile_form_share_link_description()}
            </p>
          </Box>
          <HStack className="-mt-dimension-2" gap="x2">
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
            description={
              visibility === "public"
                ? m.profile_form_explore_visibility_description()
                : m.profile_form_explore_visibility_disabled_description()
            }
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
                      {languageOptions.map(([value, label]) => (
                        <Select.Item key={value} value={value}>
                          {label ?? m.profile_form_language_auto()}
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

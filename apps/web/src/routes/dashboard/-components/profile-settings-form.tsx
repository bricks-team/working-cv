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
import { lazy, Suspense, useCallback, useState } from "react";
import { m } from "~/paraglide/messages";
import type { ProfileImportData } from "~/lib/profile-import";
import { GitHubProjectImport } from "./github-project-import";
import { ResumeFileImport } from "./resume-file-import";
import { isLanguagePreference, type LanguagePreference } from "~/lib/i18n/language-preference";

const AccountDeletionDialog = lazy(async () => ({
  default: (await import("./account-deletion-dialog")).AccountDeletionDialog,
}));

function shareOrigin(): string {
  return typeof window === "undefined" ? "" : window.location.origin;
}

const languageOptions = [
  ["auto", null],
  ["ko", "한국어"],
  ["en", "English"],
  ["ja", "日本語"],
  ["zh-Hans", "简体中文"],
  ["zh-Hant", "繁體中文"],
] as const satisfies ReadonlyArray<readonly [LanguagePreference, string | null]>;

interface ProfileSettingsFormProps {
  readonly discoverable?: boolean;
  readonly onDeleteAccount?: () => Promise<void>;
  readonly onDiscoverabilityChange?: (discoverable: boolean) => Promise<boolean | void>;
  readonly onExportData?: () => Promise<void>;
  readonly onExportPdf?: () => Promise<void>;
  readonly onExportPdfIntent?: () => void;
  readonly onImportProfileData?: (data: ProfileImportData) => Promise<boolean | void>;
  readonly onPreferredLocaleChange?: (locale: LanguagePreference) => Promise<boolean | void>;
  readonly onPublicationChange?: (published: boolean) => Promise<boolean | void>;
  readonly onPublicUrlChange?: (enabled: boolean) => Promise<boolean | void>;
  readonly onRotateShareToken?: () => Promise<string | void>;
  readonly onUsernameChange?: (username: string) => Promise<boolean | void>;
  readonly published?: boolean;
  readonly preferredLocale?: LanguagePreference;
  readonly publicUrlEnabled?: boolean;
  readonly shareToken?: string | null;
  readonly username?: string;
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
  onPublicationChange,
  onPublicUrlChange,
  onRotateShareToken,
  onUsernameChange,
  published = false,
  preferredLocale: initialPreferredLocale = "auto",
  publicUrlEnabled = true,
  shareToken: initialShareToken = null,
  username: initialUsername = "",
}: ProfileSettingsFormProps) {
  const [changingUsername, setChangingUsername] = useState(false);
  const [changingPublication, setChangingPublication] = useState(false);
  const [changingDiscoverability, setChangingDiscoverability] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [deletionOpen, setDeletionOpen] = useState(false);
  const [deletionReady, setDeletionReady] = useState(false);
  const [isPublished, setIsPublished] = useState(published);
  const [preferredLocale, setPreferredLocale] = useState(initialPreferredLocale);
  const [changingPreferredLocale, setChangingPreferredLocale] = useState(false);
  const [isDiscoverable, setIsDiscoverable] = useState(discoverable);
  const [isPublicUrlEnabled, setIsPublicUrlEnabled] = useState(publicUrlEnabled);
  const [changingPublicUrl, setChangingPublicUrl] = useState(false);
  const [shareToken, setShareToken] = useState(initialShareToken);
  const [rotatingShareToken, setRotatingShareToken] = useState(false);
  const [shareLinkCopied, setShareLinkCopied] = useState(false);
  const shareLink = shareToken ? `${shareOrigin()}/s/${shareToken}` : "";
  const [username, setUsername] = useState(initialUsername);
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

  const updatePublication = useCallback(
    async (nextPublished: boolean) => {
      if (!onPublicationChange) return;
      const previousPublished = isPublished;
      setChangingPublication(true);
      setIsPublished(nextPublished);
      try {
        const updated = await onPublicationChange(nextPublished);
        if (updated === false) {
          setIsPublished(previousPublished);
          return;
        }
        if (!nextPublished) setIsDiscoverable(false);
      } catch {
        setIsPublished(previousPublished);
      } finally {
        setChangingPublication(false);
      }
    },
    [isPublished, onPublicationChange],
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

  const updatePublicUrl = useCallback(
    async (nextEnabled: boolean) => {
      if (!onPublicUrlChange) return;
      const previousEnabled = isPublicUrlEnabled;
      setChangingPublicUrl(true);
      setIsPublicUrlEnabled(nextEnabled);
      try {
        const updated = await onPublicUrlChange(nextEnabled);
        if (updated === false) {
          setIsPublicUrlEnabled(previousEnabled);
          return;
        }
        // The directory only lists CVs that answer at their public address.
        if (!nextEnabled) setIsDiscoverable(false);
      } catch {
        setIsPublicUrlEnabled(previousEnabled);
      } finally {
        setChangingPublicUrl(false);
      }
    },
    [isPublicUrlEnabled, onPublicUrlChange],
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
      <VStack className="p-dimension-5" gap="x5">
        <Flex align="center" gap="x3" justify="between" wrap="wrap">
          <Box className="min-w-0 flex-1">
            <p className="text-label font-medium">{m.profile_form_language()}</p>
            <p
              className="mt-dimension-1 text-body-small text-foreground-neutral-subtle"
              id="language-preference-description"
            >
              {m.profile_form_language_description()}
            </p>
          </Box>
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
              className="min-w-36"
              size="small"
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
        </Flex>
        <Box className="border-border border-t" />
        <ResumeFileImport onImport={onImportProfileData} />
        <Box className="border-border border-t" />
        <GitHubProjectImport onImport={onImportProfileData} />
        <Box className="border-border border-t" />
        <Flex align="center" gap="x3" justify="between" wrap="wrap">
          <Box className="min-w-0 flex-1">
            <p className="text-label font-medium">{m.profile_form_export_pdf()}</p>
            <p className="mt-dimension-1 text-body-small text-foreground-neutral-subtle">
              {m.profile_form_export_pdf_description()}
            </p>
          </Box>
          <Button
            disabled={!onExportPdf || exportingPdf}
            loading={exportingPdf}
            onFocus={onExportPdfIntent}
            onClick={() => void exportPdf()}
            onPointerDown={onExportPdfIntent}
            onPointerEnter={onExportPdfIntent}
            type="button"
            variant="outline"
          >
            {m.profile_form_export_pdf_action()}
          </Button>
        </Flex>
        <Box className="border-border border-t" />
        <Flex align="center" gap="x3" justify="between" wrap="wrap">
          <Box className="min-w-0 flex-1">
            <p className="text-label font-medium">{m.profile_form_export_data()}</p>
            <p className="mt-dimension-1 text-body-small text-foreground-neutral-subtle">
              {m.profile_form_export_data_description()}
            </p>
          </Box>
          <Button
            disabled={!onExportData || exportingData}
            loading={exportingData}
            onClick={() => void exportData()}
            type="button"
            variant="outline"
          >
            {m.profile_form_export_data_action()}
          </Button>
        </Flex>
        <Box className="border-border border-t" />
        <Flex align="center" gap="x3" justify="between" wrap="wrap">
          <Box className="min-w-0 flex-1">
            <p className="text-label font-medium">{m.profile_form_public_visibility()}</p>
            <p
              className="mt-dimension-1 text-body-small text-foreground-neutral-subtle"
              id="public-visibility-description"
            >
              {m.profile_form_public_visibility_description()}
            </p>
          </Box>
          <Switch
            aria-describedby="public-visibility-description"
            aria-label={m.profile_form_public_visibility()}
            checked={isPublished}
            disabled={!onPublicationChange || changingPublication}
            onCheckedChange={(checked) => void updatePublication(checked)}
          />
        </Flex>
        <Box className="border-border border-t pt-dimension-5">
          <Flex align="center" gap="x3" justify="between" wrap="wrap">
            <Box className="min-w-0 flex-1">
              <p className="text-label font-medium">{m.profile_form_public_url_visibility()}</p>
              <p
                className="mt-dimension-1 text-body-small text-foreground-neutral-subtle"
                id="public-url-visibility-description"
              >
                {m.profile_form_public_url_visibility_description()}
              </p>
            </Box>
            <Switch
              aria-describedby="public-url-visibility-description"
              aria-label={m.profile_form_public_url_visibility()}
              checked={isPublicUrlEnabled}
              disabled={
                changingPublicUrl || changingPublication || !isPublished || !onPublicUrlChange
              }
              onCheckedChange={(checked) => void updatePublicUrl(checked)}
            />
          </Flex>
        </Box>
        <Box className="border-border border-t pt-dimension-5">
          <Box className="min-w-0">
            <p className="text-label font-medium">{m.profile_form_share_link()}</p>
            <p className="mt-dimension-1 text-body-small text-foreground-neutral-subtle">
              {m.profile_form_share_link_description()}
            </p>
          </Box>
          <HStack className="mt-dimension-3" gap="x2">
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
              disabled={!onRotateShareToken || rotatingShareToken || !isPublished}
              loading={rotatingShareToken}
              onClick={() => void rotateShareToken()}
              type="button"
              variant="outline"
            >
              {m.profile_form_share_link_rotate()}
            </Button>
          </HStack>
        </Box>
        <Box className="border-border border-t pt-dimension-5">
          <Flex align="center" gap="x3" justify="between" wrap="wrap">
            <Box className="min-w-0 flex-1">
              <p className="text-label font-medium">{m.profile_form_explore_visibility()}</p>
              <p
                className="mt-dimension-1 text-body-small text-foreground-neutral-subtle"
                id="explore-visibility-description"
              >
                {isPublished && isPublicUrlEnabled
                  ? m.profile_form_explore_visibility_description()
                  : m.profile_form_explore_visibility_disabled_description()}
              </p>
            </Box>
            <Switch
              aria-describedby="explore-visibility-description"
              aria-label={m.profile_form_explore_visibility()}
              checked={isDiscoverable}
              disabled={
                changingDiscoverability ||
                changingPublication ||
                changingPublicUrl ||
                !isPublished ||
                !isPublicUrlEnabled ||
                !onDiscoverabilityChange
              }
              onCheckedChange={(checked) => void updateDiscoverability(checked)}
            />
          </Flex>
        </Box>
        <Box className="border-border border-t pt-dimension-5">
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
                {isPublished && isPublicUrlEnabled
                  ? m.profile_form_public_url({ username: username || "username" })
                  : m.profile_form_public_url_unpublished({ username: username || "username" })}
              </Field.Description>
            </Field.Footer>
          </Field.Root>
        </Box>
        <Box className="border-stroke-critical border-t pt-dimension-5">
          <Flex align="center" gap="x3" justify="between" wrap="wrap">
            <Box className="min-w-0 flex-1">
              <p className="text-label font-medium text-foreground-critical">
                {m.profile_form_delete_account()}
              </p>
              <p
                className="mt-dimension-1 text-body-small text-foreground-neutral-subtle"
                id="delete-account-description"
              >
                {m.profile_form_delete_account_description()}
              </p>
            </Box>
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
          </Flex>
        </Box>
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

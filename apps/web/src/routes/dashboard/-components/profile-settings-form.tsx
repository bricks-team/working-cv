import {
  Box,
  Button,
  Field,
  Flex,
  HStack,
  Switch,
  TextField,
  VStack,
} from "@working-cv/design-system";
import { useCallback, useState } from "react";
import { m } from "~/paraglide/messages";
import type { ProfileImportData } from "~/lib/profile-import";
import { GitHubProjectImport } from "./github-project-import";
import { ResumeFileImport } from "./resume-file-import";

interface ProfileSettingsFormProps {
  readonly discoverable?: boolean;
  readonly onDiscoverabilityChange?: (discoverable: boolean) => Promise<boolean | void>;
  readonly onExportPdf?: () => Promise<void>;
  readonly onExportPdfIntent?: () => void;
  readonly onImportProfileData?: (data: ProfileImportData) => Promise<boolean | void>;
  readonly onPublicationChange?: (published: boolean) => Promise<boolean | void>;
  readonly onUsernameChange?: (username: string) => Promise<boolean | void>;
  readonly published?: boolean;
  readonly username?: string;
}

export function ProfileSettingsForm({
  discoverable = false,
  onDiscoverabilityChange,
  onExportPdf,
  onExportPdfIntent,
  onImportProfileData,
  onPublicationChange,
  onUsernameChange,
  published = false,
  username: initialUsername = "",
}: ProfileSettingsFormProps) {
  const [changingUsername, setChangingUsername] = useState(false);
  const [changingPublication, setChangingPublication] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [isPublished, setIsPublished] = useState(published);
  const [isDiscoverable, setIsDiscoverable] = useState(discoverable);
  const [username, setUsername] = useState(initialUsername);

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
      const updated = await onDiscoverabilityChange(nextDiscoverable);
      if (updated !== false) setIsDiscoverable(nextDiscoverable);
    },
    [onDiscoverabilityChange],
  );

  const exportPdf = useCallback(async () => {
    if (!onExportPdf) return;
    setExportingPdf(true);
    try {
      await onExportPdf();
    } finally {
      setExportingPdf(false);
    }
  }, [onExportPdf]);

  return (
    <Box>
      <VStack className="p-dimension-5" gap="x5">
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
              <p className="text-label font-medium">{m.profile_form_explore_visibility()}</p>
              <p
                className="mt-dimension-1 text-body-small text-foreground-neutral-subtle"
                id="explore-visibility-description"
              >
                {isPublished
                  ? m.profile_form_explore_visibility_description()
                  : m.profile_form_explore_visibility_disabled_description()}
              </p>
            </Box>
            <Switch
              aria-describedby="explore-visibility-description"
              aria-label={m.profile_form_explore_visibility()}
              checked={isDiscoverable}
              disabled={changingPublication || !isPublished || !onDiscoverabilityChange}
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
                {isPublished
                  ? m.profile_form_public_url({ username: username || "username" })
                  : m.profile_form_public_url_unpublished({ username: username || "username" })}
              </Field.Description>
            </Field.Footer>
          </Field.Root>
        </Box>
      </VStack>
    </Box>
  );
}

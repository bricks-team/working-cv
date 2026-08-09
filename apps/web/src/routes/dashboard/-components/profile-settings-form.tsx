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

interface ProfileSettingsFormProps {
  readonly experienceTimelineVisible?: boolean;
  readonly onExperienceTimelineChange?: (visible: boolean) => Promise<boolean | void>;
  readonly onPublicationChange?: (published: boolean) => Promise<boolean | void>;
  readonly onUsernameChange?: (username: string) => Promise<boolean | void>;
  readonly published?: boolean;
  readonly username?: string;
}

export function ProfileSettingsForm({
  experienceTimelineVisible = false,
  onExperienceTimelineChange,
  onPublicationChange,
  onUsernameChange,
  published = false,
  username: initialUsername = "",
}: ProfileSettingsFormProps) {
  const [changingUsername, setChangingUsername] = useState(false);
  const [isExperienceTimelineVisible, setIsExperienceTimelineVisible] =
    useState(experienceTimelineVisible);
  const [updatingExperienceTimeline, setUpdatingExperienceTimeline] = useState(false);
  const [isPublished, setIsPublished] = useState(published);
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
      const updated = await onPublicationChange(nextPublished);
      if (updated !== false) {
        setIsPublished(nextPublished);
      }
    },
    [onPublicationChange],
  );

  const updateExperienceTimeline = useCallback(
    async (visible: boolean) => {
      if (!onExperienceTimelineChange) return;
      setUpdatingExperienceTimeline(true);
      try {
        const updated = await onExperienceTimelineChange(visible);
        if (updated !== false) {
          setIsExperienceTimelineVisible(visible);
        }
      } finally {
        setUpdatingExperienceTimeline(false);
      }
    },
    [onExperienceTimelineChange],
  );

  return (
    <Box>
      <VStack className="p-dimension-5" gap="x5">
        <Flex align="center" gap="x3" justify="between" wrap="wrap">
          <Box>
            <p className="text-label font-medium">{m.profile_form_public_visibility()}</p>
            <p className="mt-dimension-1 text-body-small text-foreground-neutral-subtle">
              {m.profile_form_public_visibility_description()}
            </p>
          </Box>
          <Switch
            aria-label={m.profile_form_public_visibility()}
            checked={isPublished}
            disabled={!onPublicationChange}
            onCheckedChange={(checked) => void updatePublication(checked)}
          />
        </Flex>
        <Flex
          align="center"
          className="border-border border-t pt-dimension-5"
          gap="x3"
          justify="between"
          wrap="wrap"
        >
          <Box className="min-w-0 flex-1">
            <p className="text-label font-medium">{m.profile_form_experience_timeline()}</p>
            <p className="mt-dimension-1 text-body-small text-foreground-neutral-subtle">
              {m.profile_form_experience_timeline_description()}
            </p>
          </Box>
          <Switch
            aria-label={m.profile_form_experience_timeline()}
            checked={isExperienceTimelineVisible}
            disabled={!onExperienceTimelineChange || updatingExperienceTimeline}
            onCheckedChange={(checked) => void updateExperienceTimeline(checked)}
          />
        </Flex>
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
                {m.profile_form_public_url({ username: username || "username" })}
              </Field.Description>
            </Field.Footer>
          </Field.Root>
        </Box>
      </VStack>
    </Box>
  );
}

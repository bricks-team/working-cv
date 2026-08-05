import { Button, Box, Field, Switch, TextField, VStack } from "@working-cv/design-system";
import { useCallback, useState } from "react";
import { m } from "~/paraglide/messages";

interface ProfileSettingsFormProps {
  readonly onPublicationChange?: (published: boolean) => Promise<boolean | void>;
  readonly onUsernameChange?: (username: string) => Promise<boolean | void>;
  readonly published?: boolean;
  readonly username?: string;
}

export function ProfileSettingsForm({
  onPublicationChange,
  onUsernameChange,
  published = false,
  username: initialUsername = "",
}: ProfileSettingsFormProps) {
  const [changingUsername, setChangingUsername] = useState(false);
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

  return (
    <Box>
      <VStack className="p-dimension-5" gap="x5">
        <div className="flex flex-wrap items-center justify-between gap-dimension-3">
          <div>
            <p className="text-label font-medium">{m.profile_form_public_visibility()}</p>
            <p className="mt-dimension-1 text-body-small text-foreground-neutral-subtle">
              {m.profile_form_public_visibility_description()}
            </p>
          </div>
          <Switch
            aria-label={m.profile_form_public_visibility()}
            checked={isPublished}
            disabled={!onPublicationChange}
            onCheckedChange={(checked) => void updatePublication(checked)}
          />
        </div>
        <Box className="border-border border-t pt-dimension-5">
          <Field.Root controlId="username">
            <Field.Label>{m.profile_form_username()}</Field.Label>
            <div className="flex gap-dimension-2">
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
                {m.profile_form_public_url({ username: username || "username" })}
              </Field.Description>
            </Field.Footer>
          </Field.Root>
        </Box>
      </VStack>
    </Box>
  );
}

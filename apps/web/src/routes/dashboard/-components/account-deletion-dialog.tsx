import { Box, Button, Callout, Dialog, Field, TextField, VStack } from "@working-cv/design-system";
import { useState, type RefObject } from "react";
import { m } from "~/paraglide/messages";
import { useUnsavedWork } from "./editor-changes";

interface AccountDeletionDialogProps {
  readonly finalFocus?: RefObject<HTMLButtonElement | null>;
  readonly onConfirm: () => Promise<void>;
  readonly onOpenChange: (open: boolean) => void;
  readonly open: boolean;
  readonly username: string;
}

export function AccountDeletionDialog({
  finalFocus,
  onConfirm,
  onOpenChange,
  open,
  username,
}: AccountDeletionDialogProps) {
  const [confirmation, setConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  useUnsavedWork("saving:account-delete", deleting);

  const title = m.account_delete_title();
  const matches = confirmation.trim() === username;

  return (
    <Dialog.Root
      onOpenChange={(nextOpen) => {
        if (!deleting) onOpenChange(nextOpen);
      }}
      onOpenChangeComplete={(nextOpen) => {
        if (!nextOpen) setConfirmation("");
      }}
      open={open}
    >
      <Dialog.Content finalFocus={finalFocus} size="small">
        <Dialog.Close aria-label={m.accessibility_dialog_close({ title })} disabled={deleting} />
        <Box
          as="form"
          className="flex min-h-0 flex-1 flex-col wrap-anywhere"
          onSubmit={(event) => {
            event.preventDefault();
            if (!matches || deleting) return;
            setDeleting(true);
            void onConfirm().finally(() => setDeleting(false));
          }}
        >
          <Dialog.Header>
            <Dialog.Title>{title}</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>
            <VStack gap="x4">
              <Callout tone="critical">{m.account_delete_warning()}</Callout>
              <Dialog.Description className="mt-0">
                {m.account_delete_description()}
              </Dialog.Description>
              <Field.Root controlId="account-delete-confirmation" required>
                <Field.Label>{m.account_delete_confirm_label({ username })}</Field.Label>
                <TextField
                  autoComplete="off"
                  onChange={(event) => setConfirmation(event.target.value)}
                  placeholder={username}
                  stretch
                  type="text"
                  value={confirmation}
                />
              </Field.Root>
            </VStack>
          </Dialog.Body>
          <Dialog.Footer className="@container">
            <Button
              className="@max-[16rem]:w-full"
              disabled={deleting}
              onClick={() => onOpenChange(false)}
              type="button"
              variant="ghost"
            >
              {m.account_delete_cancel()}
            </Button>
            <Button
              className="h-auto min-h-control-height-medium py-dimension-1-5 whitespace-normal @max-[16rem]:w-full"
              disabled={!matches || deleting}
              loading={deleting}
              type="submit"
              variant="critical"
            >
              {m.account_delete_confirm()}
            </Button>
          </Dialog.Footer>
        </Box>
      </Dialog.Content>
    </Dialog.Root>
  );
}

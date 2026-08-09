import { Button, Dialog } from "@working-cv/design-system";
import { m } from "~/paraglide/messages";

interface ProfilePublicationNudgeModalProps {
  readonly onGoToSettings: () => void;
  readonly onOpenChange: (open: boolean) => void;
  readonly open: boolean;
}

export function ProfilePublicationNudgeModal({
  onGoToSettings,
  onOpenChange,
  open,
}: ProfilePublicationNudgeModalProps) {
  return (
    <Dialog.Root onOpenChange={onOpenChange} open={open}>
      <Dialog.Content size="small">
        <Dialog.Close aria-label={m.dashboard_publication_nudge_close()} />
        <Dialog.Header>
          <Dialog.Title>{m.dashboard_publication_nudge_title()}</Dialog.Title>
          <Dialog.Description>{m.dashboard_publication_nudge_description()}</Dialog.Description>
        </Dialog.Header>
        <Dialog.Body>
          <p className="text-body-small text-foreground-muted">
            {m.dashboard_publication_nudge_settings_path()}
          </p>
        </Dialog.Body>
        <Dialog.Footer>
          <Button onClick={() => onOpenChange(false)} type="button" variant="ghost">
            {m.dashboard_publication_nudge_later()}
          </Button>
          <Button onClick={onGoToSettings} type="button">
            {m.dashboard_publication_nudge_go_to_settings()}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}

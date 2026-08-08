import { Button, Dialog } from "@working-cv/design-system";
import { useEffect, useState } from "react";

interface ConfirmModalProps {
  cancelLabel: string;
  confirmLabel: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
  open: boolean;
  title: string;
}

export function ConfirmModal({
  cancelLabel,
  confirmLabel,
  message,
  onCancel,
  onConfirm,
  open,
  title,
}: ConfirmModalProps) {
  const [retainedMessage, setRetainedMessage] = useState(message);

  useEffect(() => {
    if (open) {
      setRetainedMessage(message);
    }
  }, [message, open]);

  return (
    <Dialog
      onOpenChange={(o) => {
        if (!o) {
          onCancel();
        }
      }}
      open={open}
    >
      <Dialog.Content size="small">
        <Dialog.Close />
        <Dialog.Header>
          <Dialog.Title>{title}</Dialog.Title>
        </Dialog.Header>
        <Dialog.Body>
          <Dialog.Description className="mt-0">
            {open ? message : retainedMessage}
          </Dialog.Description>
        </Dialog.Body>
        <Dialog.Footer>
          <Button onClick={onCancel} type="button" variant="ghost">
            {cancelLabel}
          </Button>
          <Button onClick={onConfirm} type="button" variant="critical">
            {confirmLabel}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}

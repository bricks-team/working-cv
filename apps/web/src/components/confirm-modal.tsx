import { Button, Dialog } from "@working-cv/design-system";
import { useState } from "react";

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
  const [retained, setRetained] = useState({ message, title });

  if (open && (message !== retained.message || title !== retained.title))
    setRetained({ message, title });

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
          <Dialog.Title>{open ? title : retained.title}</Dialog.Title>
        </Dialog.Header>
        <Dialog.Body>
          <Dialog.Description className="mt-0 wrap-anywhere">
            {open ? message : retained.message}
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

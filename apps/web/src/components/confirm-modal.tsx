import { Button, Dialog } from "@working-cv/design-system";
import { useState } from "react";

interface ConfirmModalProps {
  cancelLabel: string;
  closeLabel: string;
  confirmLabel: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
  open: boolean;
  title: string;
}

export function ConfirmModal({
  cancelLabel,
  closeLabel,
  confirmLabel,
  message,
  onCancel,
  onConfirm,
  open,
  title,
}: ConfirmModalProps) {
  const [retained, setRetained] = useState({ closeLabel, message, title });

  if (
    open &&
    (closeLabel !== retained.closeLabel || message !== retained.message || title !== retained.title)
  )
    setRetained({ closeLabel, message, title });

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
        <Dialog.Close aria-label={open ? closeLabel : retained.closeLabel} />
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

"use client";

import { Button, Dialog } from "@working-cv/design-system";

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
  return (
    <Dialog
      onOpenChange={(o) => {
        if (!o) {
          onCancel();
        }
      }}
      open={open}
    >
      <Dialog.Content className="max-w-sm">
        <Dialog.Close />
        <Dialog.Body>
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description className="mt-4 text-sm text-text-secondary">
            {message}
          </Dialog.Description>
          <div className="mt-6 flex justify-end gap-2">
            <Button onClick={onCancel} size="small" type="button" variant="ghost">
              {cancelLabel}
            </Button>
            <Button onClick={onConfirm} size="small" type="button" variant="critical">
              {confirmLabel}
            </Button>
          </div>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog>
  );
}

import { Button, Callout, Dialog } from "@working-cv/design-system";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

interface ConfirmModalProps {
  cancelLabel: string;
  children: (footer: ReactNode) => ReactNode;
  closeLabel?: string;
  confirmLabel: string;
  description?: ReactNode;
  errorLabel: string;
  finalFocus?: () => HTMLElement | boolean;
  onClosed: () => void;
  onConfirm: () => Promise<boolean>;
  onResolve: (confirmed: boolean) => void;
  open: boolean;
  signal?: AbortSignal;
  size: "small" | "large";
  title: string;
  variant?: "critical";
}

export function ConfirmModal({
  cancelLabel,
  children,
  closeLabel = cancelLabel,
  confirmLabel,
  description,
  errorLabel,
  finalFocus,
  onClosed,
  onConfirm,
  onResolve,
  open,
  signal,
  size,
  title,
  variant,
}: ConfirmModalProps) {
  const [status, setStatus] = useState<"idle" | "saving" | "failed">("idle");
  const locked = useRef(false);
  const saving = status === "saving";

  useLayoutEffect(() => {
    if (!signal) return;
    const abort = () => onResolve(false);
    if (signal.aborted) abort();
    else signal.addEventListener("abort", abort);
    return () => signal.removeEventListener("abort", abort);
  }, [onResolve, signal]);

  function cancel() {
    if (!open || locked.current) return;
    locked.current = true;
    onResolve(false);
  }

  async function confirm() {
    if (!open || locked.current || signal?.aborted) return;
    locked.current = true;
    setStatus("saving");
    let succeeded: boolean;
    try {
      succeeded = await onConfirm();
    } catch {
      succeeded = false;
    }
    if (succeeded) onResolve(true);
    else {
      locked.current = false;
      setStatus("failed");
    }
  }

  return (
    <Dialog.Root
      onOpenChange={(nextOpen) => {
        if (!nextOpen) cancel();
      }}
      onOpenChangeComplete={(nextOpen) => {
        if (!nextOpen) onClosed();
      }}
      open={open}
    >
      <Dialog.Content finalFocus={signal?.aborted ? false : finalFocus} size={size}>
        <Dialog.Close aria-label={closeLabel} disabled={saving} />
        <Dialog.Header>
          <Dialog.Title>{title}</Dialog.Title>
          {description ? <Dialog.Description>{description}</Dialog.Description> : null}
        </Dialog.Header>
        {status === "failed" ? (
          <Callout className="mx-dimension-5 mb-dimension-3 shrink-0" role="alert" tone="critical">
            {errorLabel}
          </Callout>
        ) : null}
        {children(
          <Dialog.Footer>
            <Button disabled={saving} onClick={cancel} type="button" variant="ghost">
              {cancelLabel}
            </Button>
            <Button loading={saving} onClick={() => void confirm()} type="button" variant={variant}>
              {confirmLabel}
            </Button>
          </Dialog.Footer>,
        )}
      </Dialog.Content>
    </Dialog.Root>
  );
}

import { Button, Callout, Dialog } from "@working-cv/design-system";
import { useId, useRef, useState, type ReactNode } from "react";
import type { ProfileImportData } from "~/lib/profile-import";
import { m } from "~/paraglide/messages";
import { useUnsavedWork } from "./editor-changes";

export interface ProfileImportProps {
  readonly onImport?: (data: ProfileImportData) => Promise<boolean | void>;
}

export function ProfileImportDialog({
  children,
  closeLabel,
  description,
  onClose,
  onSubmit,
  open,
  selected,
  title,
}: {
  readonly children: ReactNode;
  readonly closeLabel: string;
  readonly description: string;
  readonly onClose: () => void;
  readonly onSubmit?: () => Promise<boolean | void>;
  readonly open: boolean;
  readonly selected: ReadonlySet<string>;
  readonly title: string;
}) {
  const pending = useRef(false);
  const [saving, setSaving] = useState(false);
  const [failedSelection, setFailedSelection] = useState<ReadonlySet<string> | null>(null);
  useUnsavedWork(`saving:profile-import:${useId()}`, saving);

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen, details) => {
        if (pending.current) {
          details.cancel();
          return;
        }
        if (!nextOpen) {
          setFailedSelection(null);
          onClose();
        }
      }}
    >
      <Dialog.Content aria-busy={saving || undefined} size="large">
        <Dialog.Header>
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description className="break-keep wrap-anywhere">
            {description}
          </Dialog.Description>
          <Dialog.Close aria-label={closeLabel} disabled={saving} />
        </Dialog.Header>
        <Dialog.Body className="scroll-py-dimension-2" inert={saving || undefined}>
          {children}
        </Dialog.Body>
        <Dialog.Footer className="@container">
          {failedSelection === selected ? (
            <Callout className="w-full" tone="critical">
              {m.profile_form_import_failed()}
            </Callout>
          ) : null}
          <Dialog.Close
            disabled={saving}
            render={<Button className="@max-xs:grow" type="button" variant="ghost" />}
          >
            {m.profile_form_cancel()}
          </Dialog.Close>
          <Button
            className="tabular-nums @max-xs:grow"
            disabled={selected.size === 0 || !onSubmit || saving}
            loading={saving}
            onClick={async () => {
              if (!open || pending.current || !onSubmit || selected.size === 0) return;
              pending.current = true;
              setSaving(true);
              setFailedSelection(null);
              let saved;
              try {
                saved = (await onSubmit()) !== false;
              } catch {
                saved = false;
              } finally {
                pending.current = false;
                setSaving(false);
              }
              if (saved) onClose();
              else setFailedSelection(selected);
            }}
            type="button"
          >
            {m.profile_form_import_confirm()} ({selected.size})
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}

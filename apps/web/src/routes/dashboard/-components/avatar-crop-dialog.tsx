import { Avatar, Box, Button, cn, Dialog, Field, HStack, VStack } from "@working-cv/design-system";
import { useCallback, useState, type RefObject } from "react";
import Cropper, { type Area, type Point } from "react-easy-crop";
import "react-easy-crop/react-easy-crop.css";
import { createCroppedAvatarFile } from "./avatar-image";
import { useUnsavedWork } from "./editor-changes";
import styles from "./avatar-crop-dialog.module.css";
import { AvatarConflictError } from "~/lib/browser-api/client";
import { m } from "~/paraglide/messages";

interface AvatarCropDialogProps {
  readonly file: File;
  readonly finalFocus?: RefObject<HTMLButtonElement | null>;
  readonly imageUrl: string;
  readonly onCancel: () => void;
  readonly onCloseComplete: () => void;
  readonly onSave: (file: File) => Promise<boolean>;
  readonly open: boolean;
}

export function AvatarCropDialog({
  file,
  finalFocus,
  imageUrl,
  onCancel,
  onCloseComplete,
  onSave,
  open,
}: AvatarCropDialogProps) {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [cropArea, setCropArea] = useState<Area | null>(null);
  const [error, setError] = useState<string | AvatarConflictError | null>(null);
  const [saving, setSaving] = useState(false);
  useUnsavedWork("saving:avatar-crop", saving);
  const [zoom, setZoom] = useState(1);

  const cancel = useCallback(() => {
    if (!saving) onCancel();
  }, [onCancel, saving]);

  const save = useCallback(async () => {
    if (!cropArea || saving) return;
    setError(null);
    setSaving(true);
    try {
      const processed = await createCroppedAvatarFile(file, imageUrl, cropArea);
      if (await onSave(processed)) {
        onCancel();
      } else {
        setError(m.profile_form_avatar_upload_error());
      }
    } catch (cause) {
      setError(
        cause instanceof AvatarConflictError ? cause : m.profile_form_avatar_process_error(),
      );
    } finally {
      setSaving(false);
    }
  }, [cropArea, file, imageUrl, onCancel, onSave, saving]);

  return (
    <Dialog.Root
      onOpenChange={(nextOpen) => {
        if (!nextOpen) cancel();
      }}
      onOpenChangeComplete={(nextOpen) => {
        if (!nextOpen) onCloseComplete();
      }}
      open={open}
    >
      <Dialog.Content finalFocus={finalFocus} size="medium">
        <Dialog.Close aria-label={m.profile_form_avatar_crop_cancel()} disabled={saving} />
        <Dialog.Header>
          <Dialog.Title>{m.profile_form_avatar_crop_title()}</Dialog.Title>
          <Dialog.Description>{m.profile_form_avatar_crop_description()}</Dialog.Description>
        </Dialog.Header>
        <Dialog.Body>
          <VStack gap="x4">
            <Box
              className={cn(
                styles.cropper,
                "relative aspect-square w-full overflow-hidden rounded-container bg-background-neutral",
              )}
            >
              <Cropper
                aspect={1}
                crop={crop}
                cropShape="round"
                image={imageUrl}
                onCropChange={setCrop}
                onCropComplete={(_, pixels) => setCropArea(pixels)}
                onZoomChange={setZoom}
                restrictPosition
                showGrid={false}
                zoom={zoom}
              />
            </Box>
            <Field.Root controlId="avatar-zoom">
              <Field.Label htmlFor="avatar-zoom">{m.profile_form_avatar_zoom()}</Field.Label>
              <input
                className={`cursor-pointer ${styles.zoom}`}
                disabled={saving}
                id="avatar-zoom"
                max="3"
                min="1"
                onChange={(event) => setZoom(Number(event.target.value))}
                step="0.01"
                type="range"
                value={zoom}
              />
            </Field.Root>
            {error ? (
              <HStack align="center" gap="x2" role="alert">
                {error instanceof AvatarConflictError && error.avatarUrl ? (
                  <Avatar size="40">
                    <Avatar.Image alt={m.profile_form_avatar()} src={error.avatarUrl} />
                  </Avatar>
                ) : null}
                <p className="text-body-small text-foreground-danger">
                  {error instanceof AvatarConflictError ? m.profile_form_avatar_conflict() : error}
                </p>
              </HStack>
            ) : null}
          </VStack>
        </Dialog.Body>
        <Dialog.Footer>
          <Button disabled={saving} onClick={cancel} type="button" variant="ghost">
            {m.profile_form_cancel()}
          </Button>
          <Button disabled={!cropArea} loading={saving} onClick={() => void save()} type="button">
            {m.profile_form_avatar_crop_save()}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}

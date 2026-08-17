import { Box, Button, Field, Grid, HStack, VStack } from "@working-cv/design-system";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CvGalleryImage } from "~/lib/types";
import { cvImageUrl, removeCvImage, uploadCvImage } from "~/lib/browser-api/client";
import { m } from "~/paraglide/messages";
import { processCvGalleryImage } from "./cv-gallery-image";

const MAX_SOURCE_BYTES = 15 * 1024 * 1024;
const SUPPORTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

interface DraftImage extends CvGalleryImage {
  file?: File;
  previewUrl: string;
}

export function useCvGalleryImages(initial: readonly CvGalleryImage[] = []) {
  const initialImages = useRef([...initial]);
  const [images, setImages] = useState<DraftImage[]>(() =>
    initial.map((image) => ({ ...image, previewUrl: cvImageUrl(image.id) })),
  );
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const imagesRef = useRef(images);
  imagesRef.current = images;

  useEffect(
    () => () => {
      for (const image of imagesRef.current) if (image.file) URL.revokeObjectURL(image.previewUrl);
    },
    [],
  );

  const addFiles = useCallback(
    async (files: readonly File[]) => {
      const available = 3 - images.length;
      const selected = files.slice(0, available);
      if (files.length > available) setError(m.cv_gallery_limit_error());
      if (selected.some((file) => !SUPPORTED_TYPES.has(file.type))) {
        setError(m.cv_gallery_type_error());
        return;
      }
      if (selected.some((file) => file.size > MAX_SOURCE_BYTES)) {
        setError(m.cv_gallery_size_error());
        return;
      }
      setProcessing(true);
      try {
        const processed = await Promise.all(selected.map(processCvGalleryImage));
        setImages((current) => [
          ...current,
          ...processed.map(({ file, height, width }) => ({
            file,
            height,
            id: crypto.randomUUID(),
            previewUrl: URL.createObjectURL(file),
            width,
          })),
        ]);
        setError(null);
      } catch {
        setError(m.cv_gallery_processing_error());
      } finally {
        setProcessing(false);
      }
    },
    [images.length],
  );

  const remove = useCallback((id: string) => {
    setImages((current) => {
      const removed = current.find((image) => image.id === id);
      if (removed?.file) URL.revokeObjectURL(removed.previewUrl);
      return current.filter((image) => image.id !== id);
    });
    setError(null);
  }, []);

  const persist = useCallback(
    async (save: (images: CvGalleryImage[]) => Promise<boolean | void>) => {
      const uploadedIds: string[] = [];
      try {
        const uploadResults = await Promise.allSettled(
          images.map(async (image) => {
            if (!image.file) return { height: image.height, id: image.id, width: image.width };
            const id = await uploadCvImage(image.file);
            uploadedIds.push(id);
            return { height: image.height, id, width: image.width };
          }),
        );
        if (uploadResults.some((result) => result.status === "rejected")) {
          await Promise.allSettled(uploadedIds.map(removeCvImage));
          setError(m.cv_gallery_upload_error());
          return false;
        }
        const persisted = uploadResults.map((result) => {
          if (result.status === "rejected") throw result.reason;
          return result.value;
        });
        const saved = await save(persisted);
        if (saved === false) {
          await Promise.allSettled(uploadedIds.map(removeCvImage));
          return false;
        }
        const retained = new Set(persisted.map(({ id }) => id));
        await Promise.allSettled(
          initialImages.current
            .filter(({ id }) => !retained.has(id))
            .map(({ id }) => removeCvImage(id)),
        );
        for (const image of images) if (image.file) URL.revokeObjectURL(image.previewUrl);
        initialImages.current = persisted;
        setImages(persisted.map((image) => ({ ...image, previewUrl: cvImageUrl(image.id) })));
        return true;
      } catch {
        await Promise.allSettled(uploadedIds.map(removeCvImage));
        setError(m.cv_gallery_upload_error());
        return false;
      }
    },
    [images],
  );

  const reset = useCallback(() => {
    for (const image of images) if (image.file) URL.revokeObjectURL(image.previewUrl);
    initialImages.current = [];
    setImages([]);
    setError(null);
  }, [images]);

  return { addFiles, error, images, persist, processing, remove, reset };
}

export function CvGalleryField({
  addFiles,
  error,
  images,
  processing,
  remove,
}: Pick<
  ReturnType<typeof useCvGalleryImages>,
  "addFiles" | "error" | "images" | "processing" | "remove"
>) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <Field.Root controlId="cv-gallery-images" invalid={Boolean(error)}>
      <HStack align="center" gap="x3" justify="between">
        <VStack className="min-w-0" gap="x1">
          <Field.Label>{m.cv_gallery_label()}</Field.Label>
          <Field.Description>{m.cv_gallery_description()}</Field.Description>
        </VStack>
        <Button
          disabled={processing || images.length >= 3}
          loading={processing}
          onClick={() => inputRef.current?.click()}
          size="small"
          type="button"
          variant="outline"
        >
          {m.cv_gallery_add()}
        </Button>
      </HStack>
      <input
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        multiple
        onChange={(event) => {
          const files = [...(event.currentTarget.files ?? [])];
          event.currentTarget.value = "";
          void addFiles(files);
        }}
        ref={inputRef}
        tabIndex={-1}
        type="file"
      />
      {images.length ? (
        <Grid className="grid-cols-3" gap="x2">
          {images.map((image, index) => (
            <Box
              className="relative aspect-[4/3] overflow-hidden rounded-container bg-background-neutral-weak"
              key={image.id}
            >
              <img
                alt=""
                className="size-full object-cover"
                height={image.height}
                src={image.previewUrl}
                width={image.width}
              />
              <Button
                aria-label={m.cv_gallery_remove({ index: index + 1 })}
                className="absolute top-dimension-1 right-dimension-1 border-stroke-neutral-weak bg-background-layer-elevated hover:bg-background-neutral-weak-hover active:bg-background-neutral-weak-pressed data-[pressed]:bg-background-neutral-weak-pressed"
                onClick={() => remove(image.id)}
                size="xsmall"
                type="button"
                variant="outline"
              >
                {m.cv_gallery_remove_action()}
              </Button>
            </Box>
          ))}
        </Grid>
      ) : null}
      {error ? <Field.Error>{error}</Field.Error> : null}
    </Field.Root>
  );
}

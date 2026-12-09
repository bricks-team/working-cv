import type { CvGalleryImage } from "@working-cv/cv-document";
import { useUnsavedWork } from "./editor-changes";
import { Button, Field, Grid, HStack, Skeleton, VStack } from "@working-cv/design-system";
import { lazy, Suspense, useCallback, useId, useEffect, useRef, useState } from "react";
import { cvImageUrl, removeCvImage, uploadCvImage } from "~/lib/browser-api/client";
import { m } from "~/paraglide/messages";
import { processCvGalleryImage } from "./cv-gallery-image";

const MAX_SOURCE_BYTES = 15 * 1024 * 1024;
const SUPPORTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const DashboardCvImageGallery = lazy(async () => ({
  default: (await import("./dashboard-cv-image-gallery")).DashboardCvImageGallery,
}));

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
  const draftId = useId();
  useUnsavedWork(
    `gallery:${draftId}`,
    processing ||
      images.length !== initialImages.current.length ||
      images.some(
        (image, index) => image.file !== undefined || image.id !== initialImages.current[index]?.id,
      ),
  );
  const previewUrls = useRef<Map<string, string> | null>(null);
  useEffect(() => {
    const urls = new Map<string, string>();
    previewUrls.current = urls;
    return () => {
      previewUrls.current = null;
      for (const url of urls.values()) URL.revokeObjectURL(url);
    };
  }, []);
  const releasePreview = useCallback((id: string) => {
    const urls = previewUrls.current;
    const url = urls?.get(id);
    if (url) {
      urls?.delete(id);
      URL.revokeObjectURL(url);
    }
  }, []);

  const addFiles = useCallback(
    async (files: readonly File[]) => {
      const available = 3 - images.length;
      const selected = files.slice(0, available);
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
        const urls = previewUrls.current;
        if (!urls) return;
        const additions = processed.map(({ file, height, width }) => {
          const id = crypto.randomUUID();
          const previewUrl = URL.createObjectURL(file);
          urls.set(id, previewUrl);
          return { file, height, id, previewUrl, width };
        });
        setImages((current) => [...current, ...additions]);
        setError(files.length > available ? m.cv_gallery_limit_error() : null);
      } catch {
        setError(m.cv_gallery_processing_error());
      } finally {
        setProcessing(false);
      }
    },
    [images.length],
  );

  const remove = useCallback(
    (removed: DraftImage) => {
      releasePreview(removed.id);
      setImages((current) => current.filter((image) => image !== removed));
      setError(null);
    },
    [releasePreview],
  );

  const persist = useCallback(
    async (save: (images: CvGalleryImage[]) => Promise<boolean>) => {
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
        if (!saved) {
          await Promise.allSettled(uploadedIds.map(removeCvImage));
          return false;
        }
        const retained = new Set(persisted.map(({ id }) => id));
        await Promise.allSettled(
          initialImages.current
            .filter(({ id }) => !retained.has(id))
            .map(({ id }) => removeCvImage(id)),
        );
        for (const image of images) releasePreview(image.id);
        initialImages.current = persisted;
        setImages(persisted.map((image) => ({ ...image, previewUrl: cvImageUrl(image.id) })));
        return true;
      } catch {
        await Promise.allSettled(uploadedIds.map(removeCvImage));
        setError(m.cv_gallery_upload_error());
        return false;
      }
    },
    [images, releasePreview],
  );

  const reset = useCallback(() => {
    for (const image of images) releasePreview(image.id);
    initialImages.current = [];
    setImages([]);
    setError(null);
  }, [images, releasePreview]);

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
        className="sr-only cursor-pointer"
        data-cv-gallery-input=""
        disabled={processing || images.length >= 3}
        id="cv-gallery-images"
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
        <Suspense
          fallback={
            <Grid
              aria-busy="true"
              aria-label={m.cv_gallery_label()}
              className="grid-cols-3"
              gap="x2"
            >
              {images.map(({ id }) => (
                <Skeleton className="aspect-[4/3] w-full" key={id} />
              ))}
            </Grid>
          }
        >
          <DashboardCvImageGallery images={images} onRemove={remove} />
        </Suspense>
      ) : null}
      {error ? <Field.Error>{error}</Field.Error> : null}
    </Field.Root>
  );
}

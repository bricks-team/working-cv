import type { CvGalleryImage } from "@working-cv/cv-document";
import { Box, Button, Grid } from "@working-cv/design-system";
import { useState } from "react";
import { CvImageLightbox } from "~/components/cv-image-lightbox";
import { withUniqueKey } from "~/lib/utils";
import { m } from "~/paraglide/messages";

interface PreviewImage extends CvGalleryImage {
  readonly previewUrl: string;
}

export function DashboardCvImageGallery({
  images,
  onRemove,
}: {
  readonly images: readonly PreviewImage[];
  readonly onRemove: (image: PreviewImage) => void;
}) {
  const [viewer, setViewer] = useState({ index: 0, open: false, session: 0 });
  const galleryTitle = m.cv_gallery_label();

  return (
    <>
      <Grid className="grid-cols-3" gap="x2">
        {withUniqueKey(images, (image) => image.id).map(({ key, value: image }, index) => (
          <Box
            className="relative aspect-[4/3] overflow-hidden rounded-container border border-stroke-neutral-weak bg-background-neutral-weak"
            data-cv-gallery-card=""
            key={key}
          >
            <button
              aria-label={m.cv_gallery_open({ index: index + 1, title: galleryTitle })}
              className="block size-full cursor-zoom-in border-0 bg-transparent p-0 outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-inset focus-visible:ring-focus-ring-color select-none"
              data-cv-gallery-open=""
              onClick={() =>
                setViewer(({ session }) => ({ index, open: true, session: session + 1 }))
              }
              type="button"
            >
              <img
                alt=""
                className="size-full object-cover"
                height={image.height}
                src={image.previewUrl}
                width={image.width}
              />
            </button>
            <Button
              aria-label={m.cv_gallery_remove({ index: index + 1 })}
              className="absolute top-dimension-1 right-dimension-1 bg-background-layer-elevated hover:bg-background-neutral-weak-hover active:bg-background-neutral-weak-pressed data-[pressed]:bg-background-neutral-weak-pressed"
              onClick={() => onRemove(image)}
              size="xsmall"
              type="button"
              variant="secondary"
            >
              {m.cv_gallery_remove_action()}
            </Button>
          </Box>
        ))}
      </Grid>
      <CvImageLightbox
        key={viewer.session}
        images={images}
        imageUrls={images.map(({ previewUrl }) => previewUrl)}
        initialIndex={viewer.index}
        onClose={() => setViewer((current) => ({ ...current, open: false }))}
        open={viewer.open}
        title={galleryTitle}
      />
    </>
  );
}

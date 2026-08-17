import { ChevronLeftIcon, ChevronRightIcon } from "@working-cv/icon";
import { Dialog, IconButton } from "@working-cv/design-system";
import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useState, type KeyboardEvent } from "react";
import { cvImageUrl } from "~/lib/browser-api/client";
import type { CvGalleryImage } from "~/lib/types";
import { m } from "~/paraglide/messages";

interface CvImageLightboxProps {
  readonly images: readonly CvGalleryImage[];
  readonly initialIndex: number;
  readonly onClose: () => void;
  readonly privateImages: boolean;
  readonly title: string;
  readonly username: string;
}

export function CvImageLightbox({
  images,
  initialIndex,
  onClose,
  privateImages,
  title,
  username,
}: CvImageLightboxProps) {
  const [selectedIndex, setSelectedIndex] = useState(initialIndex);
  const [viewportRef, emblaApi] = useEmblaCarousel({
    breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } },
    loop: images.length > 1,
    startIndex: initialIndex,
  });
  const source = useCallback(
    (image: CvGalleryImage) => cvImageUrl(image.id, privateImages ? undefined : username),
    [privateImages, username],
  );

  useEffect(() => {
    if (!emblaApi) return;
    const updateSelection = () => setSelectedIndex(emblaApi.selectedScrollSnap());
    updateSelection();
    emblaApi.on("select", updateSelection);
    emblaApi.on("reInit", updateSelection);
    return () => {
      emblaApi.off("select", updateSelection);
      emblaApi.off("reInit", updateSelection);
    };
  }, [emblaApi]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      emblaApi?.scrollPrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      emblaApi?.scrollNext();
    }
  };

  const positionLabel = m.cv_gallery_position({
    current: selectedIndex + 1,
    total: images.length,
  });

  return (
    <Dialog.Root onOpenChange={(open) => !open && onClose()} open>
      <Dialog.Content
        className="inset-0 top-0 left-0 h-dvh max-h-none w-screen max-w-none translate-x-0 translate-y-0 rounded-none border-0 bg-black p-0 text-white shadow-none data-ending-style:scale-100 data-starting-style:scale-100"
        onKeyDown={handleKeyDown}
      >
        <Dialog.Header className="absolute inset-x-0 top-0 z-20 border-0 bg-gradient-to-b from-black/70 to-transparent px-[max(var(--dimension-5),env(safe-area-inset-left))] pt-[max(var(--dimension-5),env(safe-area-inset-top))] pr-dimension-16 pb-dimension-10">
          <Dialog.Title className="text-white">{title}</Dialog.Title>
          <Dialog.Description aria-live="polite" className="text-white/75">
            {positionLabel}
          </Dialog.Description>
        </Dialog.Header>
        <Dialog.Close
          aria-label={m.cv_gallery_close()}
          className="top-[max(var(--dimension-3),env(safe-area-inset-top))] right-[max(var(--dimension-3),env(safe-area-inset-right))] z-30 text-white hover:bg-white/10"
        />
        <Dialog.Body className="overflow-hidden bg-black p-0">
          <div className="h-full overflow-hidden" data-cv-gallery-viewport ref={viewportRef}>
            <div className="flex h-full touch-pan-y touch-pinch-zoom">
              {images.map((image, index) => (
                <div
                  aria-hidden={index === selectedIndex ? undefined : true}
                  className="flex min-w-0 flex-[0_0_100%] items-center justify-center px-dimension-4 py-dimension-20 sm:px-dimension-16"
                  key={image.id}
                >
                  <img
                    alt=""
                    className="max-h-full max-w-full select-none object-contain"
                    decoding="async"
                    draggable={false}
                    height={image.height}
                    src={source(image)}
                    width={image.width}
                  />
                </div>
              ))}
            </div>
          </div>
          {images.length > 1 ? (
            <>
              <IconButton
                aria-label={m.cv_gallery_previous()}
                className="absolute top-1/2 left-dimension-5 hidden -translate-y-1/2 bg-black/40 text-white hover:bg-black/60 md:inline-flex"
                icon={<ChevronLeftIcon />}
                onClick={() => emblaApi?.scrollPrev()}
                size="large"
                type="button"
              />
              <IconButton
                aria-label={m.cv_gallery_next()}
                className="absolute top-1/2 right-dimension-5 hidden -translate-y-1/2 bg-black/40 text-white hover:bg-black/60 md:inline-flex"
                icon={<ChevronRightIcon />}
                onClick={() => emblaApi?.scrollNext()}
                size="large"
                type="button"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-[max(var(--dimension-5),env(safe-area-inset-bottom))] flex justify-center gap-dimension-2"
              >
                {images.map((image, index) => (
                  <span
                    className={
                      index === selectedIndex
                        ? "size-dimension-2 rounded-pill bg-white"
                        : "size-dimension-2 rounded-pill bg-white/35"
                    }
                    key={image.id}
                  />
                ))}
              </div>
            </>
          ) : null}
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
}

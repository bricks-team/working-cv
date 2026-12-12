import type { CvGalleryImage } from "@working-cv/cv-document";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from "@working-cv/icon";
import { Dialog, IconButton } from "@working-cv/design-system";
import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useSyncExternalStore, type KeyboardEvent } from "react";
import { withUniqueKey } from "~/lib/utils";
import { m } from "~/paraglide/messages";

interface CvImageLightboxProps {
  readonly images: readonly CvGalleryImage[];
  readonly imageUrls: readonly string[];
  readonly initialIndex: number;
  readonly onClose: () => void;
  readonly open?: boolean;
  readonly title: string;
}

export function CvImageLightbox({
  images,
  imageUrls,
  initialIndex,
  onClose,
  open = true,
  title,
}: CvImageLightboxProps) {
  const [viewportRef, emblaApi] = useEmblaCarousel({
    breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } },
    loop: images.length > 1,
    startIndex: initialIndex,
  });
  const selectedIndex = useSyncExternalStore(
    useCallback(
      (notify: () => void) => {
        emblaApi?.on("select", notify).on("reInit", notify);
        return () => {
          emblaApi?.off("select", notify).off("reInit", notify);
        };
      },
      [emblaApi],
    ),
    () => emblaApi?.selectedScrollSnap() ?? initialIndex,
    () => initialIndex,
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      emblaApi?.scrollPrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      emblaApi?.scrollNext();
    }
  };

  const slides = withUniqueKey(images, (image) => image.id);
  const positionLabel = m.cv_gallery_position({
    current: selectedIndex + 1,
    total: images.length,
  });

  return (
    <Dialog.Root onOpenChange={(nextOpen) => !nextOpen && onClose()} open={open}>
      <Dialog.Content
        className="inset-0 top-0 left-0 h-dvh max-h-none w-screen max-w-none translate-x-0 translate-y-0 rounded-none border-0 bg-black p-0 text-white shadow-none data-ending-style:scale-100 data-starting-style:scale-100"
        onKeyDown={handleKeyDown}
      >
        <Dialog.Header className="absolute inset-x-0 top-0 z-20 border-0 bg-gradient-to-b from-black/70 to-transparent px-[max(var(--dimension-5),env(safe-area-inset-left))] pt-[max(var(--dimension-5),env(safe-area-inset-top))] pr-dimension-16 pb-dimension-10">
          <Dialog.Title className="line-clamp-2 text-white">{title}</Dialog.Title>
          <Dialog.Description aria-live="polite" className="text-white/75">
            {positionLabel}
          </Dialog.Description>
        </Dialog.Header>
        <Dialog.Close
          aria-label={m.cv_gallery_close()}
          className="top-[max(var(--dimension-3),env(safe-area-inset-top))] right-[max(var(--dimension-3),env(safe-area-inset-right))] z-30 text-white hover:bg-white/10"
          render={
            <IconButton
              aria-label={m.cv_gallery_close()}
              icon={<CloseIcon />}
              size="large"
              type="button"
              variant="ghost"
            />
          }
        />
        <Dialog.Body className="overflow-hidden bg-black p-0">
          <div className="h-full overflow-hidden" data-cv-gallery-viewport ref={viewportRef}>
            <div className="flex h-full touch-pan-y touch-pinch-zoom">
              {slides.map(({ key, value: image }, index) => (
                <div
                  aria-hidden={index === selectedIndex ? undefined : true}
                  className="flex min-w-0 flex-[0_0_100%] items-center justify-center px-dimension-4 py-20 sm:px-dimension-16"
                  key={key}
                >
                  <img
                    alt=""
                    className="max-h-full max-w-full select-none object-contain"
                    decoding="async"
                    draggable={false}
                    height={image.height}
                    src={imageUrls[index]}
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
                {slides.map(({ key }, index) => (
                  <span
                    className={
                      index === selectedIndex
                        ? "size-dimension-2 rounded-pill bg-white"
                        : "size-dimension-2 rounded-pill bg-white/35"
                    }
                    key={key}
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

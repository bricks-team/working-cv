import type { Pica } from "pica";

const MAX_EDGE_PX = 1600;
const MAX_OUTPUT_BYTES = 750 * 1024;
const WEBP_QUALITIES = [0.84, 0.76, 0.68, 0.6, 0.52] as const;
let imageResizerPromise: Promise<Pica> | undefined;

function getImageResizer() {
  imageResizerPromise ??= import("pica").then(({ default: createPica }) => createPica());
  return imageResizerPromise;
}

export interface ProcessedCvGalleryImage {
  file: File;
  height: number;
  width: number;
}

export async function processCvGalleryImage(file: File): Promise<ProcessedCvGalleryImage> {
  const imageResizer = await getImageResizer();
  const sourceUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(sourceUrl);
    const scale = Math.min(1, MAX_EDGE_PX / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    if (scale < 1) {
      await imageResizer.resize(image, canvas, {
        unsharpAmount: 60,
        unsharpRadius: 0.6,
        unsharpThreshold: 2,
      });
    } else {
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas is unavailable");
      context.drawImage(image, 0, 0);
    }
    const blob = await encodeWebp(imageResizer, canvas);
    return {
      file: new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "cv-image"}.webp`, {
        lastModified: Date.now(),
        type: "image/webp",
      }),
      height,
      width,
    };
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

async function encodeWebp(
  imageResizer: Pica,
  canvas: HTMLCanvasElement,
  qualityIndex = 0,
): Promise<Blob> {
  const quality = WEBP_QUALITIES[qualityIndex];
  if (quality === undefined) {
    throw new Error("Processed image exceeds the upload limit");
  }
  const blob = await imageResizer.toBlob(canvas, "image/webp", quality);
  if (blob.size <= MAX_OUTPUT_BYTES) return blob;
  return encodeWebp(imageResizer, canvas, qualityIndex + 1);
}

function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image), { once: true });
    image.addEventListener("error", () => reject(new Error("Image could not be decoded")), {
      once: true,
    });
    image.src = source;
  });
}
